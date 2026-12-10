import { createScoreEntry } from './assessments.js';
import { SCHEMA_MODES } from './state.js';
import { LANGUAGE_MATRIX } from './exam-language.js';
import {
  evaluate, examMapping, gradingBasis, labelsFor, sameExamData, selectableFinalLabels, validateProfile, validPoints
} from './exam-marking.js';

const copy = value => JSON.parse(JSON.stringify(value));
const record = value => !!value && typeof value === 'object' && !Array.isArray(value);
const own = (value,key) => Object.prototype.hasOwnProperty.call(value,key);
const exact = (value,keys) => record(value) && Object.keys(value).length === keys.length && keys.every(k => own(value,k));
const safeId = id => typeof id === 'string' && !!id.trim() && id === id.trim() &&
  !/[\u0000-\u001f\u007f]/.test(id) && !(id in Object.prototype) && id !== 'prototype';
const unique = ids => ids.every(safeId) && new Set(ids).size === ids.length;
const isExamText = value => typeof value === 'string';
const bad = 'Ungültige Korrekturdaten. Bitte Bogen, Eingaben und Übernahmestand prüfen.';

export function createSheet(profile) {
  return {version:1,profile:copy(profile),tasks:[],rows:[]};
}

export function createRow(studentId) {
  return {studentId,points:{},language:null,matrix:{},release:false,comment:'',decision:null,lastAccepted:null};
}

function feedback(profile,row) {
  const release = profile.kind !== 'sek1' && profile.languageWeight > 0 && row.release;
  return {release,matrix:release ? row.matrix : {},comment:row.comment};
}

export function examStudentName(student) {
  return [student?.firstName,student?.lastName].filter(Boolean).join(' ');
}

function cellFor(result,profile,mapping) {
  return createScoreEntry({
    valueRaw:String(result.final),
    valueNumeric:profile.kind === 'sek1' ? mapping[result.final] : result.final
  });
}

export function snapshotFor({course,assessment,student,settings},row,instant) {
  const sheet = assessment.correction;
  const {tasks,profile} = sheet;
  const result = evaluate(sheet,row,settings);
  if (!profile.reviewed || result.final == null || !validInstant(instant))
    throw new Error('Übernahme erfordert eine vollständige, geprüfte Korrektur und einen gültigen Zeitpunkt.');
  const gradeMapping = examMapping(profile,settings);
  const snapshot = copy({
    instant,courseName:course.name,assessmentTitle:assessment.title,studentName:examStudentName(student),
    date:assessment.date === '' ? null : assessment.date ?? null,tasks,profile,gradeMapping,points:row.points,language:result.language,
    decision:profile.kind === 'sek1' && profile.languageWeight ? row.decision : null,
    ...feedback(profile,row),result,cell:cellFor(result,profile,gradeMapping)
  });
  if (!validSnapshot(snapshot,profile.kind === 'sek1')) throw new Error(bad);
  return snapshot;
}

export function compareRow({assessment,settings},row) {
  const previous = row.lastAccepted;
  if (!previous) return {accepted:false,gradeChanged:false,cellChanged:false,feedbackChanged:false};
  const sheet = assessment.correction;
  const result = evaluate(sheet,row,settings);
  return {
    accepted:true,
    gradeChanged:result.final !== previous.result.final || result.raw !== previous.result.raw ||
      !sameExamData(gradingBasis(sheet,row,settings),gradingBasis(previous,previous,previous)),
    cellChanged:!sameExamData(assessment.scores?.[row.studentId],previous.cell),
    feedbackChanged:!sameExamData(feedback(sheet.profile,row),feedback(previous.profile,previous))
  };
}

function validTasks(tasks,profile) {
  return Array.isArray(tasks) && tasks.every(t => exact(t,['id','title','max']) && isExamText(t.title) &&
    t.title.trim() && t.max > 0 && validPoints(t.max,profile.step)) && unique(tasks.map(t => t.id)) &&
    Number.isSafeInteger(tasks.reduce((sum,t) => sum+t.max*2,0));
}

function validMapping(mapping) {
  return record(mapping) && selectableFinalLabels({gradeMapping:mapping}).length === Object.keys(mapping).length;
}

// A stale Sek-I decision can remain visible, but its original basis must itself be valid.
function validDecision(decision) {
  if (!exact(decision,['label','basis']) || !exact(decision.basis,['profile','tasks','language','gradeMapping'])) return false;
  const b = decision.basis;
  if (validateProfile(b.profile).length || b.profile.kind !== 'sek1' || !b.profile.languageWeight ||
      !validMapping(b.gradeMapping) || !record(b.tasks) ||
      !Object.values(b.tasks).every(t => exact(t,['max','value']))) return false;
  const tasks = Object.entries(b.tasks).map(([id,t]) => ({id,title:id,max:t.max}));
  const points = Object.fromEntries(Object.entries(b.tasks).map(([id,t]) => [id,t.value]));
  return validTasks(tasks,b.profile) && selectableFinalLabels(b).includes(decision.label) &&
    evaluate({tasks,profile:b.profile},{points,language:b.language,decision},b).final === decision.label;
}

function validInputs(sheet,row) {
  const {profile:p,tasks} = sheet;
  const maxima = new Map(tasks.map(t => [t.id,t.max]));
  if (!record(row.points) || !Object.entries(row.points).every(([id,v]) =>
      maxima.has(id) && (v === null || (validPoints(v,p.step) && v <= maxima.get(id))))) return false;
  if (row.language !== null && !labelsFor(p).includes(row.language)) return false;
  if (!isExamText(row.comment) || typeof row.release !== 'boolean' || !record(row.matrix)) return false;
  if (p.kind === 'sek1') return !row.release && !Object.keys(row.matrix).length &&
    (row.decision === null || validDecision(row.decision));
  return row.decision === null && Object.entries(row.matrix).every(([key,v]) =>
    own(LANGUAGE_MATRIX,key) && exact(v,['band','text','version']) && v.version === 1 &&
    LANGUAGE_MATRIX[key].some(item => item.band === v.band) && isExamText(v.text) && !!v.text.trim());
}

function validInstant(value) {
  return isExamText(value) && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,19) === value.slice(0,19);
}

function validSnapshot(s,sek1) {
  if (!exact(s,['instant','courseName','assessmentTitle','studentName','date','tasks','profile','gradeMapping',
      'points','language','decision','release','matrix','comment','result','cell']) ||
      !validInstant(s.instant) || ![s.courseName,s.assessmentTitle,s.studentName].every(isExamText) ||
      !(s.date === null || (isExamText(s.date) && validInstant(s.date+'T00:00:00Z'))) ||
      validateProfile(s.profile).length || !s.profile.reviewed || (s.profile.kind === 'sek1') !== sek1 ||
      !validTasks(s.tasks,s.profile) || !validInputs(s,s) || !validMapping(s.gradeMapping) ||
      (!sek1 && Object.keys(s.gradeMapping).length) || (!s.release && Object.keys(s.matrix).length) ||
      (!s.profile.languageWeight && (s.language !== null || s.release || s.decision !== null))) return false;
  const result = evaluate(s,s,s);
  return result.final !== null && sameExamData(result,s.result) &&
    sameExamData(cellFor(result,s.profile,s.gradeMapping),s.cell);
}

export function validateSheet(sheet) {
  if (!exact(sheet,['version','profile','tasks','rows']) || sheet.version !== 1) return [bad];
  const errors = validateProfile(sheet.profile);
  if (errors.length) return errors;
  if (!validTasks(sheet.tasks,sheet.profile))
    return ['Aufgaben brauchen eindeutige IDs, Titel und positive Maxima in der gewählten Schrittweite.'];
  if (!Array.isArray(sheet.rows) || !unique(sheet.rows.map(r => r?.studentId))) return [bad];
  for (const row of sheet.rows) {
    if (!exact(row,Object.keys(createRow(''))) || !validInputs(sheet,row))
      return ['Bitte BE, Maxima, Schrittweite und Sprachangaben aller Personen prüfen.'];
    if (row.lastAccepted !== null && !validSnapshot(row.lastAccepted,sheet.profile.kind === 'sek1')) return [bad];
  }
  return [];
}

export function validateRawCorrections(state) {
  if (!Array.isArray(state?.assessments)) return [];
  const marked = state.assessments.filter(a => a && Object.prototype.hasOwnProperty.call(a,'correction'));
  if (!marked.length) return [];
  if (![state.students,state.courses,state.assessments].every(list =>
      Array.isArray(list) && unique(list.map(item => item?.id)))) return [bad];
  const students = new Set(state.students.map(s => s.id));
  const courses = new Map(state.courses.map(c => [c.id,c]));
  for (const a of marked) {
    const course = courses.get(a.courseId);
    if (!course || !Object.values(SCHEMA_MODES).includes(course.schemaMode) || validateSheet(a.correction).length ||
        (course.schemaMode === SCHEMA_MODES.GRADES) !== (a.correction.profile.kind === 'sek1') ||
        !a.correction.rows.every(r => students.has(r.studentId))) return [bad];
  }
  return [];
}

export function changeSheet(sheet,nextSheet,confirmedLoss=false) {
  const kept = new Set(nextSheet.tasks.map(t => t.id));
  const removed = sheet.tasks.filter(t => !kept.has(t.id));
  const lossCount = sheet.rows.reduce((n,r) => n+removed.filter(t => r.points[t.id] != null).length,0);
  if (lossCount && !confirmedLoss) return {sheet,lossCount,errors:[lossCount+' eingetragene BE-Werte würden gelöscht.']};
  const next = {...nextSheet,rows:nextSheet.rows.map(r => {
    const points = {...r.points};
    for (const t of removed) delete points[t.id];
    const updated = {...r,points};
    if (r.decision && !sameExamData(r.decision.basis,gradingBasis(nextSheet,updated,r.decision.basis))) {
      updated.decision = null;
    }
    return updated;
  })};
  const errors = validateSheet(next);
  return {sheet:errors.length ? sheet : copy(next),errors,lossCount};
}
