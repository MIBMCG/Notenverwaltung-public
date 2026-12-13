'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {loadEsmGraph} = require('./harness/load-esm-graph.js');
const {loadModules} = require('./harness/load.js');
const {buildCourseState,addAssessment} = require('./harness/fixtures.js');
const {loadDashboardUi,findByText}=require('./harness/dashboard-app.js');

test('Sek I bietet nur schriftliche Neuanlagen und kennzeichnet weiter bearbeitbare Altbögen',()=>{
  const {document,root}=require('./harness/start-dom').createStartDocument();
  const m=loadModules(),ctx=buildCourseState(m);
  addAssessment(m,ctx,{categoryId:ctx.categoryIds.written,title:'Diktat'});
  addAssessment(m,ctx,{categoryId:ctx.categoryIds.oral,title:'Vortrag'});
  const old=addAssessment(m,ctx,{categoryId:ctx.categoryIds.other,title:'Projekt'});
  const {createSheet}=loadEsmGraph('src/domain/exam-sheet.js').exports;
  const {suggestProfile}=loadEsmGraph('src/domain/exam-marking.js').exports;
  old.correction=createSheet(suggestProfile(ctx.course,null));
  const {renderExamWorkspace}=loadEsmGraph('src/ui/exam-workspace.js',{globals:{document,setTimeout,clearTimeout}}).exports;
  const dispose=renderExamWorkspace(root,{courseId:ctx.course.id,assessmentId:old.id},{
    read:()=>ctx.state,register:()=>()=>{}
  });
  assert.match(root.textContent,/Diktat/);
  assert.doesNotMatch(root.textContent,/Vortrag/);
  assert.match(root.textContent,/Projekt · bestehender Bogen/);
  assert.match(root.textContent,/keine Noten übernehmen/);
  assert.ok(findByText(root,'Einzelkorrektur'));
  dispose();
});

test('Sammeldruck behält bestätigte Sek-I-Altbögen auch nach einem Kategoriewechsel',async()=>{
  const {document,root}=require('./harness/start-dom').createStartDocument();
  const m=loadModules(),ctx=buildCourseState(m,{studentCount:1});
  const item=addAssessment(m,ctx,{categoryId:ctx.categoryIds.written,title:'Diktat'});
  const id=ctx.students[0].id;
  const {createSheet,createRow}=loadEsmGraph('src/domain/exam-sheet.js').exports;
  const {suggestProfile}=loadEsmGraph('src/domain/exam-marking.js').exports;
  const {applyTransfer,previewTransfer}=loadEsmGraph('src/domain/exam-transfer.js').exports;
  const sheet=item.correction=createSheet({...suggestProfile(ctx.course),reviewed:true});
  sheet.tasks.push({id:'a',title:'Aufgabe',max:2});
  sheet.rows.push({...createRow(id),points:{a:2},comment:'Sicher gelöst'});
  applyTransfer(ctx.state,previewTransfer(ctx.state,item.id,[id]),'2026-12-09T12:00:00.000Z');
  item.categoryId=ctx.categoryIds.other;
  ctx.state.settings.schoolProfile={name:'Schule & Campus',logoMode:'custom',logoDataUrl:'data:image/png;base64,iVBORw0KGgoAAAAA'};
  const globals={document,setTimeout,clearTimeout,window:{alert:assert.fail}};
  const {renderExamWorkspace}=loadEsmGraph('src/ui/exam-workspace.js',{globals}).exports;
  let html='';
  const dispose=renderExamWorkspace(root,{courseId:ctx.course.id,assessmentId:item.id,mode:'course'},{
    read:()=>ctx.state,register:()=>()=>{},active:()=>true,print:value=>{html=value;}
  });
  await root._find(e=>e.tagName==='BUTTON' && e.textContent.startsWith('Sammeldruck')).dispatch('click');
  assert.match(html,/Sicher gelöst/);
  assert.match(html,/Schule &amp; Campus/);
  assert.match(html,/src="data:image\/png;base64,iVBORw0KGgoAAAAA"/);
  assert.doesNotMatch(html,/Entwurf/);
  dispose();
});

test('real calculator opens the linked workspace alongside the quick calculator',async()=>{
  const app=await loadDashboardUi();
  await app.UiShell.init('app');
  await app.root._find(e=>e.tagName==='BUTTON' && e.textContent.includes('Klausuren & Gutachten')).dispatch('click');
  assert.ok(findByText(app.root,'Klausurkorrektur'));
  assert.ok(app.root.querySelector('.exam-calculator'));
});
test('Offene Matrix warnt beim Verlassen und verhindert die automatische Sitzungssperre nicht',async()=>{
  const m=loadModules(),ctx=buildCourseState(m,{schemaMode:'uppersec'});
  const exam=addAssessment(m,ctx,{categoryId:ctx.categoryIds.written});
  const {createSheet}=loadEsmGraph('src/domain/exam-sheet.js').exports;
  const {suggestProfile}=loadEsmGraph('src/domain/exam-marking.js').exports;
  exam.correction=createSheet(suggestProfile(ctx.course));
  exam.correction.tasks.push({id:'a',title:'Aufgabe',max:2});
  const app=await loadDashboardUi({state:ctx.state});
  await app.UiShell.init('app');
  const click=text=>app.root._find(e=>e.tagName==='BUTTON' && e.textContent.includes(text)).dispatch('click');
  await click('Klausuren & Gutachten');
  const select=app.root._find(e=>e.tagName==='SELECT' && e.parentNode.textContent.startsWith('Schriftliche Leistung'));
  select.value=exam.id;await select.dispatch('change');
  await click('Einzelkorrektur');
  await click('Sprachmatrix öffnen');
  const warns=()=>{
    const event=new Event('beforeunload',{cancelable:true});
    app.sandbox.window.dispatchEvent(event);
    return event.defaultPrevented;
  };
  await app.Storage.flushPendingWrites();
  await new Promise(setImmediate);
  assert.equal(warns(),false);
  await click('13–15');
  assert.equal(warns(),true);
  await app.Storage.lockSession();
  assert.equal(app.Storage.hasSessionPassword(),false);
  assert.equal(app.root.querySelector('dialog'),null);
  assert.match(app.root.textContent,/letzte Eingabe wurde nicht gespeichert/);
});

test('raw backup validation rejects malformed private correction data',()=>{
  const m=loadModules(),ctx=buildCourseState(m);
  addAssessment(m,ctx,{categoryId:ctx.categoryIds.written}).correction={version:99};
  const {validateImportedState}=loadEsmGraph('src/transfer/import-validation.js').exports;
  assert.throws(()=>validateImportedState(ctx.state),/Korrektur/);
});

test('long transfer previews include every target and distinguish people with identical names',async()=>{
  const {createStartDocument}=require('./harness/start-dom');
  const {document,root}=createStartDocument();
  const {confirmExamList,personLabels}=loadEsmGraph('src/ui/exam-workspace.js',{globals:{document}}).exports;
  const people=Array.from({length:40},(_,i)=>({id:'s'+i,firstName:'A',lastName:'B',homeClass:'T'}));
  const labels=personLabels(people);
  assert.equal(new Set(labels.values()).size,40);
  const answer=confirmExamList(root,[...labels.values()].join('\n'),'Übernehmen');
  const dialog=root.querySelector('dialog');
  assert.ok(dialog.textContent.includes(labels.get('s39')));
  await dialog._find(e=>e.textContent==='Abbrechen').dispatch('click');
  assert.equal(await answer,false);
});

test('exam editor drains newer revisions, keeps failed edits for retry and rejects stale writes', async () => {
  const {createExamEditor} = loadEsmGraph('src/ui/exam-editor.js',{globals:{setTimeout,clearTimeout}}).exports;
  let release, fail = true;
  const saved = [];
  const editor = createExamEditor({initial:{n:0}, focus(){}, notify(){}, async save(before,next){
    assert.equal(before.n,saved.at(-1) || 0);
    if(fail) throw Error('storage');
    if(next.n===1) await new Promise(resolve=>{release=resolve});
    saved.push(next.n);
  }});
  editor.update({n:1});
  assert.equal(await editor.finish(),false);
  assert.equal(editor.isClean(),false);
  fail=false;
  const writing=editor.finish();
  editor.update({n:2});
  release();
  assert.equal(await writing,true);
  assert.deepEqual(saved,[1,2]);
  editor.update({n:3},'Ungültig');
  assert.equal(await editor.finish(),false);
  assert.deepEqual(saved,[1,2]);
  editor.update({n:4});
  editor.block('Unvollständige nächste Eingabe');
  assert.equal(await editor.finish(),false);
  assert.deepEqual(saved,[1,2,4]);
  editor.dispose();
});
test('Konflikt beim Speichern bleibt auch bei Wiederholung geschützt, Verwerfen öffnet den neuesten Bogen', async () => {
  const {document,root}=require('./harness/start-dom').createStartDocument();
  const m=loadModules(),ctx=buildCourseState(m);
  const item=addAssessment(m,ctx,{categoryId:ctx.categoryIds.written});
  const {createSheet,createRow}=loadEsmGraph('src/domain/exam-sheet.js').exports;
  const {suggestProfile}=loadEsmGraph('src/domain/exam-marking.js').exports;
  const {renderExamWorkspace}=loadEsmGraph('src/ui/exam-workspace.js',{globals:{document,setTimeout,clearTimeout}}).exports;
  const sheet=item.correction=createSheet({...suggestProfile(ctx.course),reviewed:true});
  sheet.tasks.push({id:'a',title:'Aufgabe',max:2});
  sheet.rows.push({...createRow(ctx.students[0].id),comment:'Alt'});
  let dispose;
  function navigate(view){
    dispose?.();
    root.replaceChildren();
    dispose=renderExamWorkspace(root,view,{
      read:()=>ctx.state,register:()=>()=>{},active:()=>true,navigate,commit:fn=>fn(ctx.state)
    });
  }
  navigate({courseId:ctx.course.id,assessmentId:item.id,mode:'individual'});
  const comment=root.querySelector('textarea');
  comment.value='Entwurf';
  await comment.dispatch('input');
  item.correction={...sheet,rows:[{...sheet.rows[0],comment:'Anderer Stand'}]};
  const click=text=>root._find(e=>e.tagName==='BUTTON' && e.textContent===text).dispatch('click');
  await click('Kursübersicht');
  assert.match(root.textContent,/zwischenzeitlich geändert/);
  assert.ok(findByText(root,'Erneut versuchen'));
  await click('Erneut versuchen');
  assert.equal(item.correction.rows[0].comment,'Anderer Stand');
  assert.equal(root.querySelector('textarea').value,'Entwurf');
  const discard=click('Ungespeicherte Änderungen verwerfen');
  await new Promise(setImmediate);
  await click('Verwerfen');
  await discard;
  assert.equal(root.querySelector('textarea').value,'Anderer Stand');
  dispose();
});

test('removing a person clears their private draft and an archived draft alone protects identity',()=>{
  const m=loadModules(),ctx=buildCourseState(m,{studentCount:2});
  const a=addAssessment(m,ctx,{categoryId:ctx.categoryIds.written});
  a.correction={rows:ctx.students.map(s=>({studentId:s.id,comment:'privat'}))};
  const [first,second]=ctx.students;
  assert.equal(m.DomainModel.removeStudentFromState(ctx.state,first.id),true);
  assert.equal(a.correction.rows.length,1);
  ctx.course.enrollments=[];
  ctx.course.archivedAt='2026-12-01';
  assert.equal(m.DomainModel.removeStudentFromState(ctx.state,second.id),false);
});

test('invalid BE cannot strand the editor via matrix, corrected zero survives view switch and transfer',async()=>{
  const {createStartDocument}=require('./harness/start-dom');
  const {document,root}=createStartDocument();
  const m=loadModules(),ctx=buildCourseState(m,{schemaMode:'uppersec'});
  ctx.course.subject='Biologie';
  ctx.course.upperSecContext={courseType:'basic',qualificationYear:'q1-q2'};
  const a=addAssessment(m,ctx,{categoryId:ctx.categoryIds.written,term:'2026-H1'});
  const globals={document,setTimeout,clearTimeout,window:{confirm:()=>true,alert:assert.fail}};
  const {renderExamWorkspace}=loadEsmGraph('src/ui/exam-workspace.js',{globals}).exports;
  let editor,notice;
  const dispose=renderExamWorkspace(root,{courseId:ctx.course.id,assessmentId:a.id},{
    read:()=>ctx.state,active:()=>true,register:e=>{editor=e;return ()=>{};},
    commit:async fn=>fn(ctx.state),navigate:next=>{notice=next.notice;}
  });
  const click=text=>root._find(e=>e.tagName==='BUTTON' && e.textContent===text).dispatch('click');
  assert.equal(a.correction,undefined);
  const max=root._find(e=>e.tagName==='INPUT' && e.parentNode.textContent==='Maximale BE');
  assert.equal(max.value,'');
  max.value='1';await max.dispatch('input');
  await click('Einrichtung übernehmen');
  await click('Einzelkorrektur');
  const points=root.querySelector('[data-task]');
  points.validity={badInput:false};
  points.value='2';await points.dispatch('input');
  assert.equal(await editor.finish(),false);
  await click('Sprachmatrix öffnen');
  assert.equal(root.querySelector('dialog'),null);
  points.value='0';await points.dispatch('input');
  assert.equal(points.className,'exam-red');
  const language=root._find(e=>e.tagName==='SELECT' && e.parentNode.textContent.startsWith('Sprachnote'));
  language.value='15';await language.dispatch('change');
  await click('Kursübersicht');
  assert.equal(await editor.finish(),true);
  assert.equal(a.correction.rows[0].language,15);
  assert.equal(Object.keys(a.scores).length,0);
  const transfer=click('Vollständige Noten übernehmen');
  await new Promise(resolve=>setImmediate(resolve));
  await click('Übernehmen');
  await transfer;
  assert.match(notice,/1 Note/);
  assert.equal(a.scores[ctx.students[0].id].valueNumeric,1);
  dispose();
});

test('new Sek I setup stays local until a single review action, final selection follows current inputs',async()=>{
  const {document,root}=require('./harness/start-dom').createStartDocument();
  const m=loadModules(),ctx=buildCourseState(m);
  const a=addAssessment(m,ctx,{categoryId:ctx.categoryIds.written});
  const globals={document,setTimeout,clearTimeout,window:{confirm:assert.fail,alert:assert.fail}};
  const {renderExamWorkspace}=loadEsmGraph('src/ui/exam-workspace.js',{globals}).exports;
  let editor;
  const dispose=renderExamWorkspace(root,{courseId:ctx.course.id,assessmentId:a.id},{
    read:()=>ctx.state,active:()=>true,register:e=>{editor=e;return ()=>{};},commit:async fn=>fn(ctx.state)
  });
  const button=text=>root._find(e=>e.tagName==='BUTTON' && e.textContent===text);
  const field=label=>root._find(e=>['INPUT','SELECT'].includes(e.tagName) && e.parentNode.textContent.startsWith(label));
  async function set(input,value){input.value=value;await input.dispatch(input.tagName==='SELECT'?'change':'input');}
  assert.ok(editor.isClean());
  assert.ok(!a.correction);
  await set(field('Maximale BE'),'10');
  await set(field('Sprache in %'),'10');
  assert.equal(await editor.finish(),false);
  assert.ok(button('Schema bestätigen und starten').classList.contains('primary'));
  await button('Schema bestätigen und starten').dispatch('click');
  assert.equal(a.correction.profile.reviewed,true);
  await button('Einzelkorrektur').dispatch('click');
  const points=root.querySelector('[data-task]');
  points.validity={badInput:false};
  await set(points,'8');
  await set(field('Sprachnote'),'2');
  const choice=field('Endnote festsetzen');
  assert.equal(choice.value,'');
  await set(choice,'2');
  assert.ok(button('Übernehmen und weiter').classList.contains('primary'));
  assert.equal(await editor.finish(),true);
  assert.equal(a.correction.rows[0].decision.label,'2');
  assert.equal(Object.keys(a.scores).length,0);
  await set(points,'7');
  assert.equal(choice.value,'');
  assert.ok(!button('Übernehmen und weiter').classList.contains('primary'));
  dispose();
});
