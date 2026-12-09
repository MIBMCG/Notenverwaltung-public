const test=require('node:test');
const assert=require('node:assert/strict');
const {loadEsmGraph}=require('./harness/load-esm-graph');
const load=name=>loadEsmGraph('src/domain/exam-'+name+'.js').exports;
const t=load('transfer'),s=load('sheet'),m=load('marking');
test('Schriftliche Zuordnung berücksichtigt umbenannte Rollen und zusätzliche Klassenarbeiten in Sek I',()=>{
  const settings={categoryRoles:{upperSecWrittenCategoryId:'w'},categories:[
    {id:'w',name:'Leistungsnachweise'},{id:'k',name:'Klassenarbeiten'},
    {id:'o',name:'Mündlich'},{id:'x',name:'Sonstiges'},{id:'i',name:'Klausuren',active:false}]};
  for(const schemaMode of ['grades','uppersec']){
    const allowed=categoryId=>t.isWrittenTarget({id:'c',schemaMode},{courseId:'c',categoryId,title:'Klausur'},settings);
    assert.equal(allowed('w'),true);
    for(const id of ['o','x','i']) assert.equal(allowed(id),false);
    assert.equal(allowed('k'),schemaMode==='grades');
  }
});
test('Nur bestätigte aktuelle Auswahl atomar übernehmen und Ausschlüsse begründen',()=>{
  const ids=['a','b','c','d','e','f'];
  const course={id:'k',name:'K',subject:'Chemie',schemaMode:'uppersec',enrollments:ids.map(studentId=>({studentId,withdrawn:studentId==='d'}))};
  const sheet=s.createSheet(m.suggestProfile(course,'Q2'));
  sheet.tasks=[{id:'x',title:'1',max:100}];
  sheet.rows=ids.map(studentId=>({...s.createRow(studentId),points:{x:studentId==='e'?null:0},language:0}));
  const a={id:'x',courseId:'k',title:'X',categoryId:'w',correction:sheet,scores:{
    b:{status:'valid',valueRaw:'9',valueNumeric:9},c:{status:'missing',valueRaw:'4'},f:{status:'excused'}}};
  const state={courses:[course],students:ids.map(id=>({id,firstName:'Alex',lastName:'Test'})),assessments:[a],settings:{categories:[{id:'w',name:'Schriftlich',active:true}]}};
  const preview=()=>t.previewTransfer(state,'x',ids);
  const p=preview(),now='2026-12-09T10:00:00.000Z';
  assert.equal(p.items.filter(i=>!i.reason).length,2);
  assert.equal(p.items[1].overwrite,true);
  sheet.rows[1].points.x=1;
  const before=JSON.stringify(state);
  assert.throws(()=>t.applyTransfer(state,p,now));
  assert.equal(JSON.stringify(state),before);
  const approved=preview();
  t.applyTransfer(state,approved,now);
  assert.equal(a.scores.a.valueRaw,'0');
  assert.equal(a.scores.b.valueRaw,'0');
  assert.equal(a.scores.c.valueRaw,'4');
  assert.throws(()=>t.applyTransfer(state,approved,now));
  assert.equal(s.validateRawCorrections(state).length,0);
  delete a.scores.a;
  assert.equal(preview().items[0].overwrite,true);
  course.archivedAt=now;
  assert.ok(preview().items.every(i=>i.reason));
});

test('Q4, Teilfreigabe, Schreibfehler und Wiederholung in genau einer Transaktion',async()=>{
  const {createStateCommitter}=loadEsmGraph('src/ui/state-commit.js').exports;
  const ids=['a','b','c'];
  const course={id:'k',name:'K',subject:'Physik',schemaMode:'uppersec',
    upperSecContext:{courseType:'basic',qualificationYear:'q3-q4'},
    enrollments:ids.map(studentId=>({studentId,writtenExamSubjectQ4:studentId!=='c'}))};
  const sheet=s.createSheet(m.suggestProfile(course,'Q4'));
  sheet.tasks=[{id:'x',title:'1',max:100}];
  sheet.rows=ids.map(studentId=>({...s.createRow(studentId),points:{x:95},language:10}));
  const a={id:'x',courseId:'k',title:'X',categoryId:'w',term:'2026-H2',correction:sheet,
    scores:{a:{status:'valid',valueRaw:null,valueNumeric:null}}};
  let state={courses:[course],students:ids.map(id=>({id,firstName:'Alex',lastName:'Test'})),
    assessments:[a],settings:{weightTemplates:[],categories:[{id:'w',name:'Schriftlich',active:true}]}};
  const now='2026-12-09T10:00:00.000Z';
  const all=t.previewTransfer(state,'x',ids);
  assert.equal(all.items[2].reason,'Nicht vorgesehen');
  assert.equal(all.items[0].overwrite,false);
  sheet.rows[0].release=true;
  assert.throws(()=>t.applyTransfer(state,all,now));
  const approved=t.previewTransfer(state,'x',['a','b']);
  const before=JSON.stringify(state);
  let writes=0;
  const committer=createStateCommitter({readState:()=>state,publishState:next=>{state=next;},
    enqueue:fn=>fn(),readEpoch:()=>0,persistState:async()=>{if(++writes===1) throw Error('Speicherfehler');}});
  const save=()=>committer.commit(candidate=>t.applyTransfer(candidate,approved,now));
  await assert.rejects(save(),/Speicherfehler/);
  assert.equal(JSON.stringify(state),before);
  await save();
  assert.equal(writes,2);
  assert.deepEqual(Object.keys(state.assessments[0].scores),['a','b']);
  assert.ok(state.assessments[0].correction.rows[1].lastAccepted);
  assert.equal(state.assessments[0].correction.rows[2].lastAccepted,null);
  await assert.rejects(save(),/Vorschau/);
  assert.equal(writes,2);
  const single=t.previewTransfer(state,'x',['b']);
  state.assessments[0].correction.tasks[0].title='Neu';
  assert.throws(()=>t.applyTransfer(state,single,now));
  t.applyTransfer(state,t.previewTransfer(state,'x',['b']),now);
  assert.equal(state.assessments[0].correction.rows[0].lastAccepted.tasks[0].title,'1');
  assert.equal(state.assessments[0].correction.rows[1].lastAccepted.tasks[0].title,'Neu');
});
