'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {loadEsmGraph}=require('./harness/load-esm-graph');
const {loadModules}=require('./harness/load');
const {buildCourseState,addAssessment}=require('./harness/fixtures');
const {createStartDocument}=require('./harness/start-dom');

function workspace(mode='individual'){
  const {document,root}=createStartDocument();
  const modules=loadModules(),ctx=buildCourseState(modules,{studentCount:2});
  const exam=addAssessment(modules,ctx,{categoryId:ctx.categoryIds.written});
  const ids=ctx.students.map(s=>s.id);
  const {createSheet,createRow}=loadEsmGraph('src/domain/exam-sheet.js').exports;
  const {suggestProfile}=loadEsmGraph('src/domain/exam-marking.js').exports;
  const {previewTransfer,applyTransfer}=loadEsmGraph('src/domain/exam-transfer.js').exports;
  const sheet=exam.correction=createSheet({...suggestProfile(ctx.course),reviewed:true});
  sheet.tasks.push({id:'a',title:'Aufgabe',max:2});
  sheet.rows=ids.map(id=>({...createRow(id),points:{a:2}}));
  const globals={document,setTimeout,clearTimeout,window:{confirm:assert.fail,alert:assert.fail}};
  const {renderExamWorkspace}=loadEsmGraph('src/ui/exam-workspace.js',{globals}).exports;
  const visits=[];
  const actions={read:()=>ctx.state,register:()=>()=>{},active:()=>true,
    commit:fn=>fn(ctx.state),navigate:v=>visits.push(v)};
  const mount=()=>renderExamWorkspace(root,{courseId:ctx.course.id,assessmentId:exam.id,mode,studentId:ids[0]},actions);
  const accept=()=>applyTransfer(ctx.state,previewTransfer(ctx.state,exam.id,ids),'2026-12-01T10:00:00.000Z');
  const click=text=>root._find(e=>e.tagName==='BUTTON' && e.textContent===text).dispatch('click');
  return {document,root,ids,exam,rows:sheet.rows,actions,visits,mount,accept,click};
}

test('Hinweise unterscheiden druckbare, geänderte und ausgeschlossene Arbeiten',()=>{
  const action=(w,text)=>w.root._find(e=>e.tagName==='BUTTON' && e.textContent===text).classList.contains('primary');
  const ready=workspace();ready.accept();ready.mount();
  assert.ok(action(ready,'Gutachten drucken'));
  const changed=workspace();changed.accept();changed.exam.correction.tasks[0].title='Neuer Aufgabentitel';changed.mount();
  assert.ok(action(changed,'Übernehmen und weiter'));
  assert.ok(!action(changed,'Gutachten drucken'));
  const absent=workspace();absent.accept();
  absent.actions.read().courses[0].enrollments[0].withdrawn=true;
  absent.mount();
  assert.ok(!action(absent,'Gutachten drucken'));
  assert.ok(!action(absent,'Übernehmen und weiter'));
});

test('Neue Einzelnote wird direkt übernommen',async()=>{
  const w=workspace();w.mount();
  await w.click('Note übernehmen');
  assert.ok(w.exam.scores[w.ids[0]]);
  assert.equal(w.visits.length,1);
});

test('Übernehmen und weiter wechselt erst nach erfolgreicher Speicherung',async()=>{
  const w=workspace();w.mount();
  w.actions.commit=()=>{throw Error('Speicherung fehlgeschlagen');};
  await w.click('Übernehmen und weiter');
  assert.equal(w.visits.length,0);
  assert.equal(w.exam.scores[w.ids[0]],undefined);
  w.actions.commit=fn=>fn(w.actions.read());
  await w.click('Übernehmen und weiter');
  assert.ok(w.exam.scores[w.ids[0]]);
  assert.equal(w.visits[0].studentId,w.ids[1]);
});

test('Geändertes Feedback aktualisiert den bestätigten Stand direkt',async()=>{
  const w=workspace();w.accept();w.rows[0].comment='Neu';w.mount();
  await w.click('Note übernehmen');
  assert.equal(w.rows[0].lastAccepted.comment,'Neu');
});

test('Sammelvorschau aktualisiert nur geänderte Einträge',async()=>{
  const w=workspace('course');w.accept();
  const old=w.rows[0].lastAccepted;
  w.rows[1].comment='Hinweis';w.mount();
  const pending=w.click('Vollständige Noten übernehmen');
  await new Promise(setImmediate);
  const dialog=w.root.querySelector('dialog');
  assert.ok(dialog);
  assert.match(dialog.textContent,/Rückmeldung/);
  assert.equal(dialog.querySelector('.primary').textContent,'Übernehmen');
  await w.click('Übernehmen');await pending;
  assert.equal(w.rows[0].lastAccepted,old);
  assert.equal(w.rows[1].lastAccepted.comment,'Hinweis');
});

test('Abweichende Tabelle verlangt eine Bestätigung und Escape bricht ab',async()=>{
  const w=workspace();w.accept();
  delete w.exam.scores[w.ids[0]];w.mount();
  const pending=w.click('Note übernehmen');
  await new Promise(setImmediate);
  const dialog=w.root.querySelector('dialog');
  assert.ok(dialog);
  assert.equal(w.document.activeElement.textContent,'Abbrechen');
  await dialog.dispatch('cancel');await pending;
  assert.equal(w.exam.scores[w.ids[0]],undefined);
  assert.equal(w.visits.length,0);
});

test('Unveränderte Auswahl meldet den Stand ohne Dialog und Schreibvorgang',async()=>{
  const w=workspace('course');w.accept();w.mount();
  await w.click('Vollständige Noten übernehmen');
  assert.match(w.root.querySelector('[role="status"]').textContent,/unverändert/i);
  assert.equal(w.visits.length,0);
});

test('Eine Sperre während der Vorschau verhindert Übernahme und Navigation',async()=>{
  const w=workspace('course');w.mount();
  const pending=w.click('Vollständige Noten übernehmen');
  await new Promise(setImmediate);
  w.actions.active=()=>false;
  await w.click('Übernehmen');await pending;
  assert.equal(Object.keys(w.exam.scores).length,0);
  assert.equal(w.visits.length,0);
});

test('Eine nach der Vorschau geänderte Note bleibt erhalten',async()=>{
  const w=workspace('course');w.mount();
  const pending=w.click('Vollständige Noten übernehmen');
  await new Promise(setImmediate);
  w.exam.scores[w.ids[0]]={valueRaw:'3',valueNumeric:3,status:'valid'};
  await w.click('Übernehmen');await pending;
  assert.equal(w.exam.scores[w.ids[0]].valueRaw,'3');
  assert.equal(w.exam.scores[w.ids[1]],undefined);
  assert.match(w.root.querySelector('[role="status"]').textContent,/Vorschau/);
  assert.equal(w.visits.length,0);
});

test('Leere Druckauswahl meldet sich direkt in der Ansicht',async()=>{
  const w=workspace('course');w.mount();
  await w.click('Sammeldruck');
  assert.match(w.root.querySelector('[role="status"]').textContent,/Keine bestätigten Gutachten/);
  assert.equal(w.root.querySelector('dialog'),null);
});
