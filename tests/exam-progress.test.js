'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {loadEsmGraph}=require('./harness/load-esm-graph');
const load=name=>loadEsmGraph('src/domain/exam-'+name+'.js').exports;
const {createSheet,createRow}=load('sheet');
const {suggestProfile}=load('marking');
const {applyTransfer,previewTransfer}=load('transfer');

function mixedCourse(){
  const people=['first','language','new','zero','confirmed','ready','missing','excused','withdrawn','unscheduled']
    .map(id=>({id,firstName:'Alex',lastName:id}));
  const course={id:'k',name:'K',subject:'Physik',schemaMode:'uppersec',
    upperSecContext:{courseType:'basic',qualificationYear:'q3-q4'},
    enrollments:people.map(({id})=>({studentId:id,withdrawn:id==='withdrawn',writtenExamSubjectQ4:id!=='unscheduled'}))};
  const settings={weightTemplates:[],categories:[{id:'w',name:'Schriftlich',active:true}]};
  const sheet=createSheet(suggestProfile(course,'Q4'));
  sheet.tasks=[{id:'x',title:'Aufgabe',max:100}];
  sheet.rows=people.filter(p=>p.id!=='new').map(({id})=>({...createRow(id),
    points:{x:id==='first'?null:id==='zero'?0:100},language:id==='language'?null:id==='zero'?0:15}));
  const assessment={id:'a',courseId:course.id,title:'X',categoryId:'w',term:'2026-H2',correction:sheet,
    scores:{missing:{status:'missing'},excused:{status:'excused'}}};
  const state={courses:[course],students:people,assessments:[assessment],settings};
  applyTransfer(state,previewTransfer(state,assessment.id,['zero','confirmed']),'2026-12-09T10:00:00.000Z');
  // A manually entered grade without a confirmed transfer.
  assessment.scores.ready={...assessment.scores.confirmed};
  return {course,assessment,settings,people,sheet};
}

const loadProgress=()=>loadEsmGraph('src/ui/exam-progress.js').exports;

test('Fortschritt zählt nur vorgesehene bewertbare Arbeiten und erkennt die bestätigte Null',()=>{
  const {examProgress}=loadProgress();
  const exam=mixedCourse(),p=examProgress(exam);
  assert.equal(exam.assessment.scores.zero.valueRaw,'0');
  assert.deepEqual([p.total,p.complete,p.accepted],[6,3,2]);
  assert.deepEqual(Array.from(p.openIds),['first','language','new']);
});

test('Der Fortschritt folgt dem Entwurf, unabhängig von reinen Rückmeldungsänderungen',()=>{
  const {examProgress}=loadProgress();
  const exam=mixedCourse();
  const draft=structuredClone(exam.sheet);
  const row=draft.rows.find(r=>r.studentId==='confirmed');
  row.comment='Neue Rückmeldung';
  const afterFeedback=examProgress({...exam,sheet:draft});
  assert.equal(afterFeedback.accepted,2);
  row.points.x=99; // The rounded grade stays at 15 NP.
  const afterPointsChange=examProgress({...exam,sheet:draft});
  assert.deepEqual([afterPointsChange.complete,afterPointsChange.accepted],[3,1]);
  assert.equal(exam.sheet.rows.find(r=>r.studentId==='confirmed').points.x,100);
});

test('Bearbeitungsfehler und eine abweichende Tabelle mindern die aktuellen Zähler',()=>{
  const {examProgress}=loadProgress();
  const exam=mixedCourse();
  exam.assessment.scores.zero={...exam.assessment.scores.confirmed};
  const p=examProgress({...exam,invalidIds:new Set(['confirmed','withdrawn'])});
  assert.deepEqual([p.total,p.complete,p.accepted],[6,2,0]);
});

test('Nächste offene Arbeit folgt der Personenreihenfolge und springt zyklisch',()=>{
  const {nextOpen}=loadProgress();
  const people=['first','second','third','last'].map(id=>({id}));
  const [first,second,,last]=people.map(p=>p.id);
  assert.equal(nextOpen(people,[last,second],first),second);
  assert.equal(nextOpen(people,[first],last),first);
  assert.equal(nextOpen(people,[first],first),null);
  assert.equal(nextOpen(people,[],first),null);
});
