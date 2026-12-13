'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {loadEsmGraph}=require('./harness/load-esm-graph');
const {loadModules}=require('./harness/load');
const {buildCourseState,addAssessment}=require('./harness/fixtures');
const {createStartDocument}=require('./harness/start-dom');

function workspace(mode='individual',upper=false,studentCount=2){
  const {document,root}=createStartDocument();
  const modules=loadModules(),ctx=buildCourseState(modules,{studentCount,...(upper?{schemaMode:'uppersec'}:{})});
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
  const mount=(view={})=>renderExamWorkspace(root,{courseId:ctx.course.id,assessmentId:exam.id,mode,studentId:ids[0],...view},actions);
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

for(const mode of ['course','individual']) test('Korrekturfortschritt aktualisiert sich aus der Eingabe · '+mode,async()=>{
  const w=workspace(mode);w.accept();w.mount();
  const progress=w.root.querySelector('.exam-progress');
  assert.ok(progress,'Korrekturfortschritt fehlt');
  assert.match(progress.textContent,/2 von 2 korrigiert · 2 Noten übernommen/);
  if(mode==='course'){
    const select=w.root._find(e=>e.type==='checkbox');
    select.checked=true;await select.dispatch('change');
    assert.match(progress.textContent,/2 von 2 korrigiert · 2 Noten übernommen/);
  }
  const point=w.root.querySelector('[data-task]');
  point.validity={badInput:false};
  point.value='';await point.dispatch('input');
  assert.match(progress.textContent,/1 von 2 korrigiert · 1 Note übernommen/);
  point.value='0';await point.dispatch('input');
  assert.match(progress.textContent,/2 von 2 korrigiert · 1 Note übernommen/);
});

test('Nächste offene Arbeit überspringt vollständige und ausgeschlossene Personen und kehrt zum Anfang zurück',async()=>{
  const w=workspace('individual',false,4);
  w.rows[0].points.a=null;
  w.rows[2].points.a=null;
  w.exam.scores[w.ids[2]]={status:'missing'};
  w.mount({studentId:w.ids[3]});
  await w.click('Nächste offene Arbeit');
  const person=()=>w.root._find(e=>e.tagName==='SELECT' && e.parentNode.textContent.startsWith('Person'));
  assert.equal(person().value,w.ids[0]);
  assert.ok(w.root.querySelector('.exam-next-open').disabled);
});

test('Ungültige Eingaben blockieren den Sprung zur offenen Arbeit',async()=>{
  const w=workspace();w.rows[1].points.a=null;w.mount();
  const jump=w.root.querySelector('.exam-next-open');
  assert.ok(jump);
  assert.equal(jump.disabled,false);
  const point=w.root.querySelector('[data-task]');
  point.validity={badInput:false};
  point.value='3';await point.dispatch('input');
  assert.equal(jump.disabled,true);
  await w.click('Nächste offene Arbeit');
  assert.equal(w.root.querySelector('[data-task]'),point);
  point.value='2';await point.dispatch('input');
  assert.equal(jump.disabled,false);
});

test('Einzelkorrektur zeigt das berechnete Ergebnis neben der wirksamen Tabellennote',()=>{
  const w=workspace();w.accept();
  w.exam.scores[w.ids[0]]={valueRaw:'3',valueNumeric:3,status:'valid'};
  w.mount();
  assert.match(w.root.querySelector('.exam-grade-calculated').textContent,/Berechnetes Ergebnis\s*1\+/);
  assert.match(w.root.querySelector('.exam-grade-table').textContent,/In der Notentabelle\s*3/);
  assert.match(w.root.textContent,/Tabellennote abweichend/);
});

for(const mode of ['course','individual']) test('Tabellennote erscheint nur für gültige, nicht leere Einträge · '+mode,()=>{
  for(const [status,valueRaw,expected] of [['missing','9','–'],['excused','8','–'],['valid',' ','–'],['valid',0,'0']]){
    const w=workspace(mode,true);
    w.exam.scores[w.ids[0]]={status,valueRaw,valueNumeric:Number(valueRaw)};
    w.mount();
    const shown=mode==='course'?w.root.querySelector('.exam-summary').textContent.split(' · Tabelle ').at(-1):
      w.root.querySelector('.exam-grade-table').querySelector('dd').textContent;
    assert.equal(shown,mode==='individual' && expected==='0'?'0 NP':expected,`${status} (${valueRaw})`);
  }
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
  await w.click('Sammeldruck · alle (2)');
  assert.match(w.root.querySelector('[role="status"]').textContent,/Keine bestätigten Gutachten/);
  assert.equal(w.root.querySelector('dialog'),null);
});

test('Sammeldruck behält die Auswahl auch nach Übernahme bei',async()=>{
  const w=workspace('course'),prints=[];
  w.actions.print=html=>prints.push(html);
  w.rows.forEach((row,i)=>row.comment='Privat_'+i);
  w.accept();
  w.rows.forEach(row=>row.comment+=' neu');
  const dispose=w.mount();
  const check=w.root._find(e=>e.type==='checkbox');
  check.checked=true;await check.dispatch('change');
  const pending=w.click('Auswahl übernehmen (1)');
  await new Promise(setImmediate);
  await w.click('Übernehmen');await pending;
  dispose();w.root.replaceChildren();w.mount(w.visits[0]);
  assert.ok(w.root._find(e=>e.type==='checkbox').checked);
  await w.click('Sammeldruck · Auswahl (1)');
  const chosen=w.rows.find(row=>row.lastAccepted.comment.endsWith(' neu'));
  const other=w.rows.find(row=>row!==chosen);
  assert.ok(prints[0].includes(chosen.comment));
  assert.ok(!prints[0].includes(other.comment));
});

test('Entfernte Auswahl lässt sich ausdrücklich zurücksetzen und erweitert sich nie selbst',async()=>{
  const w=workspace('course'),prints=[];
  w.actions.print=html=>prints.push(html);
  w.accept();w.mount({selected:['entfernt']});
  await w.click('Sammeldruck · Auswahl (1)');
  assert.equal(prints.length,0);
  await w.click('Auswahl zurücksetzen');
  await w.click('Sammeldruck · alle (2)');
  assert.equal(prints[0].match(/<article>/g).length,2);
});

test('Eine offene Auswahl druckt keine fremde bestätigte Arbeit',async()=>{
  const w=workspace('course');
  let printed=false;
  w.actions.print=()=>{printed=true;};
  w.accept();w.mount();
  const check=w.root._find(e=>e.type==='checkbox');
  check.checked=true;await check.dispatch('change');
  const point=w.root.querySelector('[data-task]');
  point.validity={badInput:false};point.value='';await point.dispatch('input');
  await w.click('Sammeldruck · Auswahl (1)');
  assert.equal(printed,false);
  assert.match(w.root.textContent,/Keine bestätigten Gutachten/);
});

for(const [mode,button] of [['course','Sammeldruck · alle (2)'],['individual','Gutachten drucken'],['history','Letzten bestätigten Stand drucken']]){
  test('Namensgleichheit verlangt Zuordnung ohne gedruckte Kennungen · '+mode,async()=>{
    const w=workspace(mode==='history'?'individual':mode),prints=[];
    w.actions.print=html=>prints.push(html);
    const students=w.actions.read().students;
    for(const s of students) Object.assign(s,{firstName:'Alex',lastName:'Test'});
    w.accept();
    if(mode==='history') students[0].lastName='Geändert';
    w.mount();
    let pending=w.click(button);await new Promise(setImmediate);
    const dialog=w.root.querySelector('dialog');
    assert.ok(dialog);
    assert.match(dialog.textContent,/Bogen 1/);
    await w.click('Abbrechen');await pending;
    assert.equal(prints.length,0);
    pending=w.click(button);await new Promise(setImmediate);
    await w.click('Drucken');await pending;
    assert.ok(prints[0].includes((mode==='history'?'Alex Test':'Test, Alex')+' · Bogen 1'));
    if(mode==='course') assert.match(prints[0],/Test, Alex · Bogen 2/);
    for(const id of w.ids) assert.ok(!prints[0].includes(id));
    assert.equal(w.rows[0].lastAccepted.studentName,'Alex Test');
  });
}

test('Gleichlautende Namen sind im Dialog unterscheidbar und Bogennummern kollidieren nicht mit Namen',async()=>{
  const w=workspace('course',false,3),prints=[];
  w.actions.print=html=>prints.push(html);
  const [a,b,c]=w.actions.read().students;
  Object.assign(a,{firstName:'Alex René',lastName:'Test'});
  Object.assign(b,{firstName:'ALEX  RENE\u0301',lastName:'TEST'});
  Object.assign(c,{firstName:'Alex René · Bogen 1',lastName:'Test'});
  w.accept();
  w.rows[0].comment='Aktuelle Rückmeldung';
  w.mount();
  const pending=w.click('Sammeldruck · alle (3)');await new Promise(setImmediate);
  const dialog=w.root.querySelector('dialog');
  for(const s of [a,b]) assert.ok(dialog.textContent.includes(s.id));
  await w.click('Drucken');await pending;
  const names=Array.from(prints[0].matchAll(/<dt>Name<\/dt><dd>(.*?)<\/dd>/g),
    match=>match[1].normalize().replace(/\s+/g,' ').toLowerCase());
  assert.equal(new Set(names).size,3);
  assert.match(prints[0],/Aktuelle Rückmeldung/);
  for(const s of [a,b]) assert.ok(!prints[0].includes(s.id));
});

for(const mode of ['course','individual']) test('Ungültige BE verbergen das Ergebnis bis zur Korrektur · '+mode,async()=>{
  const w=workspace(mode);w.accept();
  let editor;w.actions.register=e=>{editor=e;return ()=>{};};
  w.mount();
  const input=w.root.querySelector('[data-task]'),area=input.closest('tr')||w.root;
  const resultPattern=/Ergebnis\s*1\+/;
  input.validity={badInput:false};
  input.value='3';await input.dispatch('input');
  assert.doesNotMatch(area.textContent,resultPattern);
  assert.doesNotMatch(area.textContent,/Übernommen/);
  if(mode==='individual') assert.equal(area.querySelector('.exam-grade-table').querySelector('dd').textContent,'1+');
  assert.equal(await editor.finish(),false);
  input.value='0';await input.dispatch('input');
  assert.match(area.textContent,/0 \/ 2 BE/);
  input.value='2';await input.dispatch('input');
  assert.match(area.textContent,resultPattern);
  assert.match(area.textContent,/Übernommen/);
  assert.equal(await editor.finish(),true);
});

test('Offene Matrix überwacht Text und Note, Abbruch verwirft nur Dialogänderungen',async()=>{
  const w=workspace('individual',true);
  let editor;w.actions.register=e=>{editor=e;return ()=>{};};
  w.mount();await w.click('Sprachmatrix öffnen');
  const dialog=w.root.querySelector('dialog');
  const item=dialog._find(e=>e.tagName==='BUTTON' && e.textContent.includes('13–15'));
  await item.dispatch('click');
  assert.equal(editor.isClean(),false);
  assert.equal(await editor.finish(),false);
  await item.dispatch('click');
  assert.equal(editor.isClean(),true);
  const score=dialog.querySelector('select');
  score.value='0';await score.dispatch('change');
  assert.equal(await editor.finish(),false);
  await w.click('Abbrechen');
  assert.equal(editor.isClean(),true);
  assert.equal(w.rows[0].language,null);
  await w.click('Sprachmatrix öffnen');
  const next=w.root.querySelector('dialog');
  await next._find(e=>e.tagName==='BUTTON' && e.textContent.includes('13–15')).dispatch('click');
  await next.dispatch('cancel');
  assert.equal(editor.isClean(),true);
  await w.click('Sprachmatrix öffnen');
  const last=w.root.querySelector('dialog');
  await last._find(e=>e.tagName==='BUTTON' && e.textContent.includes('13–15')).dispatch('click');
  await w.click('Übernehmen');
  assert.equal(await editor.finish(),true);
  assert.equal(Object.keys(w.exam.correction.rows[0].matrix).length,1);
});
