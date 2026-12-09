import { STANDARD_GRADE_LABELS, SCHEMA_MODES } from './state.js';
import { parseGradeLabel } from './grading.js';

const berlin = [95,90,85,80,75,70,65,60,55,50,45,40,33,27,20,0];
// Startwerte des Sek-I-Schnellrechners. Vor der Übernahme schulintern prüfen.
const lower = [100,95,90,85,80,75,70,65,60,55,50,45,35,30,25,0];

export function suggestProfile(course, phase) {
  const sek1 = course?.schemaMode === SCHEMA_MODES.GRADES;
  const science = /^(biologie|bio|chemie|physik)$/i.test(String(course?.subject || '').trim());
  const fixed = course?.schemaMode === SCHEMA_MODES.UPPERSEC && science && /^Q[1-4]$/i.test(phase);
  return {
    kind: sek1 ? 'sek1' : fixed ? 'berlin' : 'custom',
    thresholds: [...(sek1 ? lower : berlin)], languageWeight: sek1 ? 0 : 10,
    step: 1, rounding: 'nearest', cap: !sek1, reviewed: fixed
  };
}

export function labelsFor(profile) {
  return profile.kind === 'sek1' ? [...STANDARD_GRADE_LABELS] : berlin.map((_,i) => 15-i);
}

export function validateProfile(p) {
  if (!p || !['berlin','custom','sek1'].includes(p.kind) ||
      Object.keys(p).some(k => !['kind','thresholds','languageWeight','step','rounding','cap','reviewed'].includes(k)) ||
      typeof p.reviewed !== 'boolean' || typeof p.cap !== 'boolean' ||
      !['nearest','up','down'].includes(p.rounding) || ![1,0.5].includes(p.step))
    return ['Bitte Schema, Schrittweite und Rundung prüfen.'];
  const errors = [];
  if (!Number.isFinite(p.languageWeight) || p.languageWeight < 0 || p.languageWeight > 99)
    errors.push('Der Sprachanteil muss zwischen 0 und 99 % liegen.');
  const t = p.thresholds;
  if (!Array.isArray(t) || t.length !== 16 || t[15] !== 0 ||
      !Array.from(t).every((v,i) => Number.isFinite(v) && v >= 0 && v <= 100 && (!i || v < t[i-1])))
    errors.push('Alle 16 Grenzen müssen von höchstens 100 % streng bis 0 % fallen.');
  if (p.kind === 'berlin' && (!p.reviewed || p.languageWeight !== 10 || p.step !== 1 ||
      p.rounding !== 'nearest' || !p.cap || JSON.stringify(t) !== JSON.stringify(berlin)))
    errors.push('Das Berliner Profil ist geschützt.');
  return errors;
}

export function validPoints(value, step) {
  return Number.isFinite(value) && value >= 0 && Number.isSafeInteger(value*2) && Number.isInteger(value/step);
}

// Auch wissenschaftliche Schreibweise ohne gerundete Prozent-Zwischenwerte vergleichen.
function fraction(value) {
  const [digits, exponent = '0'] = String(value).split('e');
  const decimals = (digits.split('.')[1] || '').length - Number(exponent);
  return [BigInt(digits.replace('.','')) * 10n ** BigInt(Math.max(0,-decimals)),
    10n ** BigInt(Math.max(0,decimals))];
}

function grade(value,max,p) {
  const index = p.thresholds.findIndex(limit => {
    const [n,d] = fraction(limit);
    return BigInt(value*2)*100n*d >= BigInt(max*2)*n;
  });
  return labelsFor(p)[index];
}

export function taskBand(value,max,profile) {
  const errors = validateProfile(profile);
  const empty = {share:null,band:'neutral',errors};
  if (value == null) return empty;
  if (!validPoints(max,profile?.step) || !max || !validPoints(value,profile?.step) || value > max)
    errors.push('BE oder Maximum ungültig.');
  if (errors.length) return empty;
  const g = grade(value,max,profile);
  const index = profile.kind === 'sek1' ? Math.min(4,Number(g[0])-1)
    : g >= 13 ? 0 : g >= 10 ? 1 : g >= 7 ? 2 : g >= 5 ? 3 : 4;
  return {share:value/max,band:['green','lightgreen','yellow','orange','red'][index],errors};
}

export function sameExamData(a,b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(k =>
    Object.prototype.hasOwnProperty.call(b,k) && sameExamData(a[k],b[k]));
}

export function examMapping(profile,settings) {
  if (profile.kind !== 'sek1') return {};
  const mapping = settings?.gradeMapping || {};
  const keys = new Set([...STANDARD_GRADE_LABELS,...selectableFinalLabels(settings)]);
  return Object.fromEntries([...keys].filter(k => Object.prototype.hasOwnProperty.call(mapping,k))
    .map(k => [k,mapping[k]]));
}

function numeric(label,mapping) {
  return typeof label === 'string' && label === label.trim() && Object.prototype.hasOwnProperty.call(mapping,label)
    ? parseGradeLabel(label,mapping) : null;
}

export function selectableFinalLabels(settings) {
  const mapping = settings?.gradeMapping || {};
  const keys = new Set([...STANDARD_GRADE_LABELS,...Object.keys(mapping)]);
  return [...keys].filter(label => numeric(label,mapping) !== null);
}

export function gradingBasis(sheet,row,settings) {
  const p = sheet.profile;
  return {
    profile:p,
    tasks:Object.fromEntries(sheet.tasks.map(t => [t.id,{max:t.max,value:row.points[t.id] ?? null}])),
    language:p.languageWeight ? row.language ?? null : null,
    gradeMapping:p.languageWeight ? examMapping(p,settings) : {}
  };
}

export function evaluate(sheet,row,settings) {
  const p = sheet?.profile;
  const r = {total:0,max:0,open:[],errors:validateProfile(p),subject:null,language:null,
    raw:null,rounded:null,capped:false,final:null};
  if (r.errors.length) return r;
  if (!sheet.tasks.length) r.open.push('Aufgaben');
  for (const t of sheet.tasks) {
    const value = row?.points?.[t.id];
    if (!validPoints(t.max,p.step) || !t.max) {
      r.errors.push('Ungültiges Aufgabenmaximum.');
      continue;
    }
    r.max += t.max;
    if (value == null) r.open.push(t.title || t.id);
    else if (!validPoints(value,p.step) || value > t.max) r.errors.push('BE für Aufgabe ' + (t.title || t.id) + ' prüfen.');
    else r.total += value;
  }
  if (!Number.isSafeInteger(r.max*2)) r.errors.push('Summe der Maxima zu groß.');
  if (!r.errors.length && !r.open.length) r.subject = grade(r.total,r.max,p);
  const sek1 = p.kind === 'sek1';
  const w = p.languageWeight;
  if (w) {
    if (row?.language == null) r.open.push('Sprache');
    else if (!labelsFor(p).includes(row.language)) r.errors.push('Sprachnote prüfen.');
    else r.language = row.language;
  }
  if (r.errors.length || r.open.length) return r;
  if (sek1) {
    const mapping = examMapping(p,settings);
    const subject = numeric(r.subject,mapping);
    const language = w ? numeric(r.language,mapping) : 0;
    if (subject == null || language == null) {
      r.errors.push('Rechenwert der Fach- oder Sprachnote fehlt.');
      return r;
    }
    r.raw = w ? (subject*(100-w)+language*w)/100 : subject;
    if (!Number.isFinite(r.raw)) r.errors.push('Rechenwert außerhalb des gültigen Bereichs.');
    else if (!w) r.final = r.subject;
    else if (numeric(row.decision?.label,mapping) != null &&
        sameExamData(row.decision.basis,gradingBasis(sheet,row,settings))) r.final = row.decision.label;
    else r.open.push('Endnote festsetzen');
    return r;
  }
  const [n,d] = fraction(w);
  const denominator = 100n*d;
  const sum = BigInt(r.subject)*(denominator-n)+BigInt(r.language ?? 0)*n;
  r.raw = (r.subject*(100-w)+(r.language ?? 0)*w)/100;
  const offset = p.rounding === 'up' ? denominator-1n : p.rounding === 'down' ? 0n : denominator/2n;
  r.rounded = Number((sum+offset)/denominator);
  r.capped = p.cap && r.subject === 0 && r.rounded > 1;
  r.final = r.capped ? 1 : r.rounded;
  return r;
}

export function confirmGrade(sheet,row,settings,label) {
  if (sheet.profile.kind !== 'sek1' || !sheet.profile.languageWeight ||
      numeric(label,examMapping(sheet.profile,settings)) == null)
    throw new Error('Bitte eine gültige Endnote wählen.');
  const basis = JSON.parse(JSON.stringify(gradingBasis(sheet,row,settings)));
  const next = {...row,decision:{label,basis}};
  if (evaluate(sheet,next,settings).final !== label) throw new Error('Bitte zuerst die Eingaben vervollständigen.');
  return next;
}
