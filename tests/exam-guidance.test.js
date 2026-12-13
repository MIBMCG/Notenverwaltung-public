'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {loadEsmGraph}=require('./harness/load-esm-graph');
const {loadModules}=require('./harness/load');
const {buildCourseState,addAssessment}=require('./harness/fixtures');
const {createStartDocument}=require('./harness/start-dom');
const {createSheet,createRow}=loadEsmGraph('src/domain/exam-sheet.js').exports;
const {suggestProfile}=loadEsmGraph('src/domain/exam-marking.js').exports;

function fixture(t,{upper=true,mode='individual',reduced=false}={}){
  const {root,document}=createStartDocument();
  const modules=loadModules();
  const ctx=buildCourseState(modules,{studentCount:2,schemaMode:upper?'uppersec':'grades'});
  const exam=addAssessment(modules,ctx,{categoryId:ctx.categoryIds.written});
  const sheet=exam.correction=createSheet({...suggestProfile(ctx.course),reviewed:true,languageWeight:10});
  const ids=ctx.students.map(s=>s.id);
  sheet.tasks=[{id:'a',title:'Teil A',max:2}];
  sheet.rows=ids.map(id=>({...createRow(id),points:{a:2}}));
  const stored=new Map();
  const localStorage={getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)};
  const globals={document,setTimeout,clearTimeout,localStorage,window:{matchMedia:()=>({matches:reduced})}};
  const {renderExamWorkspace}=loadEsmGraph('src/ui/exam-workspace.js',{globals}).exports;
  let dispose;
  const prints=[];
  const actions={read:()=>ctx.state,register:()=>()=>{},active:()=>true,commit:fn=>fn(ctx.state),print:html=>prints.push(html),navigate:mount};
  function mount(view={mode,courseId:ctx.course.id,assessmentId:exam.id,studentId:ids[0]}){
    dispose?.();
    root.replaceChildren();
    dispose=renderExamWorkspace(root,view,actions);
  }
  t.after(()=>dispose?.());
  const click=text=>root.querySelectorAll('button').find(node=>node.textContent===text).dispatch('click');
  const get=selector=>root.querySelector(selector);
  const label=text=>root.querySelectorAll('select').find(node=>node.parentNode.textContent.startsWith(text));
  return {mount,actions,exam,sheet,ids,root,stored,prints,document,click,get,label,
    hint:()=>get('.exam-hint')?.textContent,pulse:()=>get('.exam-pulse')};
}
async function enter(input,value){
  input.validity={badInput:false};
  input.value=value;
  await input.dispatch(input.tagName==='SELECT'?'change':'input');
}

test('Vollständig nach Sprachnote, nur ein Pulsziel und kein Wiederholen beim Tippen oder Neuzeichnen',async t=>{
  const w=fixture(t);
  w.sheet.rows[0].points={};
  w.mount();
  assert.match(w.hint()||'',/Teil A/);
  const points=w.get('[data-task]');
  points.focus();
  await enter(points,'0');
  assert.match(w.hint(),/Sprachnote/);
  assert.ok(w.pulse()===w.label('Sprachnote'));
  assert.ok(w.document.activeElement===points);
  await enter(w.label('Sprachnote'),'0');
  assert.equal(w.root.querySelectorAll('.exam-pulse').length,1);
  assert.equal(w.pulse().textContent,'Übernehmen und weiter');
  await w.pulse().dispatch('animationend');
  const comment=w.get('textarea');
  comment.focus();
  await enter(comment,'A');
  await enter(comment,'AB');
  assert.ok(w.document.activeElement===comment);
  assert.equal(w.pulse(),null);
  await w.click('Einzelkorrektur');
  assert.equal(w.pulse(),null);
  await w.click('Note übernehmen');
  assert.equal(w.pulse()?.textContent,'Gutachten drucken');
  await enter(w.get('textarea'),'Neu');
  assert.equal(w.pulse(),null);
  await enter(w.get('textarea'),'AB');
  assert.ok(!w.pulse(),'Beim Zurücktippen zur bestätigten Rückmeldung darf der Druck nicht pulsieren.');
  await enter(w.get('textarea'),'Neu');
  await w.click('Letzten bestätigten Stand drucken');
  assert.match(w.prints[0],/AB/);
  assert.doesNotMatch(w.prints[0],/>Neu</);
});

test('Die Bewertung nennt die gewählte Person auch bei langen gleichlautenden Namen vollständig',async t=>{
  const w=fixture(t);
  for(const s of w.actions.read().students) Object.assign(s,{firstName:'Selma Marie Annemarie',lastName:'Beispiel mit langem Namen'});
  w.mount();
  const score=()=>w.get('.exam-score')?.textContent||'';
  assert.match(score(),/Beispiel mit langem Namen, Selma Marie Annemarie/);
  assert.ok(score().includes(w.ids[0]));
  await w.click('Weiter');
  assert.ok(score().includes(w.ids[1]));
  assert.ok(!score().includes(w.ids[0]));
});

test('Nur Hinweise und Hilfe aus bleiben lokal, Pflichtfelder und Fehler bleiben sichtbar',async t=>{
  const w=fixture(t);w.mount();
  const mode=w.get('[aria-label="Bedienhilfe"]');
  assert.equal(mode?.value,'on');
  await enter(w.label('Sprachnote'),'12');
  assert.ok(w.pulse());
  await enter(mode,'text');
  assert.equal(w.pulse(),null);
  assert.match(w.hint(),/übernehmen/i);
  await enter(mode,'off');
  assert.equal(w.hint(),'');
  w.mount();
  assert.equal(w.get('[aria-label="Bedienhilfe"]').value,'off');
  assert.deepEqual([...w.stored.values()],['off']);
  assert.ok(w.label('Sprachnote').classList.contains('exam-required'));
  await enter(w.get('[data-task]'),'3');
  assert.match(w.get('.exam-save').textContent,/BE zwischen/);
  assert.equal(w.pulse(),null);
});

for(const reason of ['Bewegung aus','reduzierte Bewegung','Überschreiben','Eingabefehler','Speicherfehler']){
  test('Kein Puls bei '+reason,async t=>{
    const w=fixture(t,{reduced:reason==='reduzierte Bewegung'});
    if(reason==='Bewegung aus') w.document.body.setAttribute('data-motion','off');
    if(reason==='Überschreiben') w.exam.scores[w.ids[0]]={status:'valid',valueRaw:'0',valueNumeric:0};
    w.mount();
    await enter(w.label('Sprachnote'),'13');
    if(reason==='Eingabefehler') await enter(w.get('[data-task]'),'3');
    if(reason==='Speicherfehler'){
      w.actions.commit=()=>{throw Error('Speicher voll');};
      await w.click('Kursübersicht');
    }
    if(reason.endsWith('fehler')){
      assert.equal(w.hint(),'','Die konkrete Fehlermeldung genügt.');
      assert.match(w.get('.exam-save').textContent,/BE zwischen|Speicher voll/);
    }else assert.ok(w.hint());
    assert.equal(w.pulse(),null);
    if(reason==='Überschreiben') assert.match(w.hint(),/Tabellennote/);
    if(reason.endsWith('fehler')) assert.doesNotMatch(w.hint(),/übernehmen/i);
  });
}

test('Sek I verlangt vor der Übernahme die Endnote, Sprung fokussiert das erste offene Feld',async t=>{
  const w=fixture(t,{upper:false});w.mount();
  await enter(w.label('Sprachnote'),'2');
  assert.match(w.hint()||'',/Endnote/);
  assert.ok(w.pulse()===w.label('Endnote'));
  await enter(w.label('Endnote'),'1');
  assert.equal(w.pulse()?.textContent,'Übernehmen und weiter');
  await w.click('Nächste offene Arbeit');
  assert.ok(w.document.activeElement===w.label('Sprachnote'));
});

test('Einrichten fokussiert fehlende und neu angelegte Maxima erst nach Freigabe und unterstützt gültige Eingaben',async t=>{
  const w=fixture(t,{mode:'setup'});
  delete w.exam.correction;
  const create=w.document.createElement;
  w.document.createElement=tag=>{
    const node=create(tag),focus=node.focus;
    node.focus=()=>{if(!w.get('.exam-workspace')?.inert) focus.call(node);};
    return node;
  };
  w.mount();
  await enter(w.get('[aria-label="Bedienhilfe"]'),'off');
  await w.get('.exam-start').dispatch('click');
  assert.ok(w.document.activeElement===w.get('.exam-task-max'));
  assert.match(w.get('.exam-save').textContent,/maximalen BE/);
  assert.equal(w.hint(),'');
  await enter(w.get('[aria-label="Bedienhilfe"]'),'on');
  await w.click('Entfernen');
  await w.get('.exam-start').dispatch('click');
  assert.ok(w.document.activeElement===w.get('.exam-task-max'));
  await enter(w.get('.exam-task-max'),'10');
  assert.ok(w.pulse()===w.get('.exam-start'));
  await enter(w.get('.exam-task-max'),'0.5');
  assert.equal(w.pulse(),null);
});

test('Einrichten empfiehlt keine Löschung bereits bewerteter Aufgaben',async t=>{
  const w=fixture(t,{mode:'setup'});
  w.sheet.tasks.push({id:'b',title:'B',max:3});
  w.mount();
  await w.click('Entfernen');
  assert.match(w.hint()||'',/entfern|verloren/i);
  assert.equal(w.pulse(),null);
});

test('Entfernen einer leeren Aufgabe hebt die jetzt vollständige Einrichtung einmal hervor',async t=>{
  const w=fixture(t,{mode:'setup'});
  w.mount();
  await w.click('Aufgabe hinzufügen');
  assert.equal(w.pulse(),null);
  const remove=w.root.querySelectorAll('button').filter(node=>node.textContent==='Entfernen').at(-1);
  await remove.dispatch('click');
  assert.ok(w.pulse()===w.get('.exam-start'),'Der sichtbare Bestätigungsknopf muss pulsieren.');
  await w.pulse().dispatch('animationend');
  await enter(w.get('.exam-task-max'),'3');
  assert.equal(w.pulse(),null);
});

test('Kursübersicht führt nach der letzten BE zum eindeutigen Sprachfeld der Auswahl',async t=>{
  const w=fixture(t,{mode:'course'});
  w.sheet.rows[1].points={};
  w.mount();
  const check=w.root.querySelectorAll('.exam-check')[1].querySelector('input');
  check.checked=true;
  await check.dispatch('change');
  const input=w.root.querySelectorAll('[data-task]')[1];
  input.focus();
  await enter(input,'0');
  assert.match(w.hint(),/Sprachnote/);
  assert.ok(w.pulse()===input.closest('tr').querySelector('select'));
  assert.ok(w.document.activeElement===input);
  await w.pulse().dispatch('animationend');
  await enter(input,'2');
  assert.equal(w.pulse(),null);
  await enter(input,'3');
  assert.equal(w.hint(),'');
  assert.equal(w.pulse(),null);
});

test('Kursübersicht hebt bei mehreren fehlenden Sprachnoten kein beliebiges Feld hervor und wahrt Überschreibwarnungen',async t=>{
  const w=fixture(t,{mode:'course'});
  w.exam.scores[w.ids[0]]={status:'valid',valueRaw:'0',valueNumeric:0};
  w.mount();
  assert.match(w.hint(),/Sprachnoten/);
  assert.equal(w.pulse(),null);
  await enter(w.label('Sprachnote'),'13');
  assert.match(w.hint(),/Tabellennoten/);
  assert.equal(w.pulse(),null);
});

test('Kursübersicht berücksichtigt die Auswahl für Sammeldruck und Übernahme',async t=>{
  const w=fixture(t,{mode:'course'});
  w.sheet.rows[0].language=12;
  const {previewTransfer,applyTransfer}=loadEsmGraph('src/domain/exam-transfer.js').exports;
  const state=w.actions.read();
  applyTransfer(state,previewTransfer(state,w.exam.id,[w.ids[0]]),'2026-12-01T10:00:00.000Z');
  w.mount();
  const checks=w.root.querySelectorAll('.exam-check').map(node=>node.querySelector('input'));
  checks[1].checked=true;await checks[1].dispatch('change');
  assert.doesNotMatch(w.hint()||'',/Sammeldruck/);
  await enter(w.root.querySelectorAll('select').filter(node=>node.parentNode.textContent.startsWith('Sprachnote'))[1],'0');
  assert.equal(w.pulse()?.textContent,'Auswahl übernehmen (1)');
  checks[0].checked=true;await checks[0].dispatch('change');
  checks[1].checked=false;await checks[1].dispatch('change');
  assert.match(w.hint(),/Sammeldruck/);
  await w.click('Einzelkorrektur');
  await w.click('Kursübersicht');
  assert.equal(w.get('.exam-check').querySelector('input').checked,true);
  await w.click('Sammeldruck · Auswahl (1)');
  assert.equal(w.prints[0].match(/<article>/g).length,1);
});
