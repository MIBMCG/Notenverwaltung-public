import { suggestProfile, labelsFor, selectableFinalLabels, evaluate, confirmGrade, taskBand, sameExamData } from '../domain/exam-marking.js';
import { createSheet, createRow, changeSheet, compareRow, snapshotFor, examStudentName } from '../domain/exam-sheet.js';
import { LANGUAGE_MATRIX } from '../domain/exam-language.js';
import { previewTransfer, applyTransfer, isWrittenTarget, isAssessmentNotScheduledForStudent } from '../domain/exam-transfer.js';
import { resolveQualificationPhase } from '../domain/courses.js';
import { getSettingsForCourse } from '../domain/course-settings.js';
import { generateId, SCHEMA_MODES, SCORE_STATUS } from '../domain/state.js';
import { createExamEditor } from './exam-editor.js';
import { examProgress, nextOpen } from './exam-progress.js';
import { createExamGuidance } from './exam-guidance.js';
import { reportPage, printDocument } from './exam-report.js';

const clone=value=>JSON.parse(JSON.stringify(value));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const name=s=>[s.lastName,s.firstName].filter(Boolean).join(', ');
const nameKey=value=>value?.normalize('NFC').trim().replace(/\s+/g,' ').replace(/ *, */g,', ').toLocaleLowerCase('de');
export function personLabels(people){
  const counts=new Map();
  for(const s of people){
    const key=nameKey(name(s));
    counts.set(key,(counts.get(key)||0)+1);
  }
  return new Map(people.map(s=>[s.id,counts.get(nameKey(name(s)))===1 ? name(s) :
    [name(s),s.homeClass,s.importKey||s.id,s.importKey?s.id:null].filter(Boolean).join(' · ')]));
}

const cancelDialogs=new WeakMap();
function cycleDialogFocus(event){
  if(event.key!=='Tab' || event.target.closest('dialog')!==event.currentTarget) return;
  const controls=Array.from(event.currentTarget.querySelectorAll('button, input, select, textarea, summary'))
    .filter(node=>!node.disabled && !node.hidden && node.tabIndex!==-1 && node.getClientRects?.().length!==0);
  const from=event.shiftKey?controls.at(0):controls.at(-1);
  if(event.target===from || !controls.includes(event.target)){
    event.preventDefault();
    (event.shiftKey?controls.at(-1):controls.at(0))?.focus();
  }
}
export function confirmExamList(parent,message,accept){
  return new Promise(resolve=>{
    const dialog=el('dialog',parent,null,'exam-confirm');
    dialog.setAttribute('aria-label','Auswahl prüfen');
    dialog.addEventListener('keydown',cycleDialogFocus);
    el('p',dialog,message);
    const controls=bar(dialog);
    const finish=value=>{cancelDialogs.delete(dialog);dialog.close?.();dialog.remove();resolve(value);};
    cancelDialogs.set(dialog,()=>finish(false));
    const cancel=button(controls,'Abbrechen',()=>finish(false));
    button(controls,accept,()=>finish(true),/Verwerfen|entfernen/.test(accept)?'danger':'primary');
    dialog.addEventListener('cancel',event=>{event.preventDefault();finish(false);});
    dialog.showModal();
    cancel.focus();
  });
}
const criteria={norms:'Sprachliche Normen',expression:'Ausdruck und Aufbau',form:'Äußere Form'};
const number=value=>value===''?null:Number(value);
const show=value=>value==null?'–':String(value).replace('.',',');
const profileName=p=>p.kind==='berlin'?'Berlin · Naturwissenschaften':'Eigenes Schema';
function el(tag,parent,text,cls){
  const node=document.createElement(tag);
  if(text!=null) node.textContent=text;
  if(cls) node.className=cls;
  if(parent) parent.appendChild(node);
  return node;
}
function button(parent,text,click,cls){
  const b=el('button',parent,text,cls);
  b.type='button';
  b.addEventListener('click',click);
  return b;
}
function select(parent,label,options,value,change){
  const wrapper=el('label',parent,label);
  const input=el('select',wrapper);
  for(const [key,text] of options) el('option',input,text).value=key;
  input.value=value??'';
  input.addEventListener('change',()=>change(input.value,input));
  return input;
}
function field(parent,label,value,change,type='text'){
  const wrap=el('label',parent,label);
  const input=el(type==='textarea'?'textarea':'input',wrap);
  if(type!=='textarea') input.type=type;
  input.value=value??'';
  input.addEventListener('input',()=>change(input.value,input));
  return input;
}
function check(parent,label,value,change){
  const wrap=el('label',parent,null,'exam-check');
  const box=el('input',wrap);
  box.type='checkbox';box.checked=value;
  box.addEventListener('change',()=>change(box.checked,box));
  el('span',wrap,label);
  return box;
}
const bar=parent=>el('div',parent,null,'exam-bar');
const errorText=error=>error?.message || 'Die Änderung konnte nicht gespeichert werden.';

export function renderExamWorkspace(container,view,actions){
  const root=el('section',container,null,'section exam-workspace');
  const state=actions.read();
  const courses=state.courses.filter(c=>!c.archivedAt || state.assessments.some(a=>a.courseId===c.id && a.correction));
  const course=courses.find(c=>c.id===view.courseId) || courses.find(c=>!c.archivedAt);
  const settings=getSettingsForCourse(course,state);
  const archived=!!course?.archivedAt;
  const written=a=>isWrittenTarget(course,a,settings);
  const eligible=a=>a.courseId===course?.id && (a.correction || (!archived && written(a)));
  const assessments=state.assessments.filter(eligible);
  const assessment=assessments.find(a=>a.id===view.assessmentId);
  const upper=course?.schemaMode===SCHEMA_MODES.UPPERSEC;
  const phase=resolveQualificationPhase(course,assessment?.term);
  const initial=assessment?.correction || null;
  let sheet=initial,disposed=false,busy=false;
  const guidance=createExamGuidance(root,view);
  const header=el('div',root,null,'exam-dialog-header');
  const heading=el('div',header);
  const title=el('h2',heading,actions.embedded?'Gutachten · '+assessment.title:'Klausurkorrektur');
  if(actions.embedded){
    const date=assessment.date?.replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$3.$2.$1');
    el('p',heading,[course.name,phase,course.subject!==course.name && course.subject,date].filter(Boolean).join(' · '));
  }
  title.tabIndex=-1;
  if(!assessment) el('p',root,'Wähle eine schriftliche Leistung. Der Schnellrechner steht weiter unten.');
  const chooser=actions.embedded?null:bar(root);
  const body=el('div',root,null,'exam-body');
  const footer=el('div',root,null,'exam-footer');
  const messages=el('div',footer,null,'exam-messages');
  const status=el('p',messages,'','exam-save');
  status.setAttribute('role','status');
  messages.appendChild(guidance.hint);
  const recovery=el('div',footer);
  const actionsRow=el('div',footer,null,'exam-actions-row');
  const setupHint='Einrichtung bitte übernehmen oder Änderungen verwerfen.';
  function editableTarget(current){
    const target=current.assessments.find(a=>a.id===assessment.id && a.courseId===course.id);
    const owner=current.courses.find(c=>c.id===course.id);
    if(!target || !owner || owner.archivedAt) return null;
    if((actions.embedded || !target.correction) && !isWrittenTarget(owner,target,getSettingsForCourse(owner,current))) return null;
    return target;
  }
  function reload(next){
    // Validate before the host removes the current workspace and its close handler.
    if(actions.embedded && !editableTarget(actions.read())) return actions.back(course.id,assessment.id);
    return actions.navigate(next);
  }
  function notify(message,error=false,failedSave=false){
    if(status.textContent!==message) status.textContent=message;
    const isError=error && !!message && message!==setupHint;
    status.classList.toggle('exam-error',isError);
    guidance.setError(isError);
    if(recovery.firstChild) recovery.replaceChildren();
    if(failedSave){
      const buttons=bar(recovery);
      button(buttons,'Erneut versuchen',()=>guarded(()=>{}));
      button(buttons,'Ungespeicherte Änderungen verwerfen',()=>guarded(async()=>{
        if(!editor.canDiscard()) return;
        const accept=await confirmExamList(root,
          'Alle noch ungespeicherten Änderungen an diesem Bogen gehen verloren. Gespeicherte Eingaben und Tabellennoten bleiben erhalten.',
          'Verwerfen');
        if(accept && !disposed && actions.active() && editor.canDiscard()) reload({...view});
      },false),'danger');
      status.scrollIntoView?.({block:'nearest'});
    }
  }
  const editor=createExamEditor({initial,notify,focus:()=> (root.querySelector('[aria-invalid="true"]')||recovery.querySelector('button')||body.querySelector('.exam-task-max.exam-required')||title).focus(),
    save:(before,next)=>actions.commit(candidate=>{
      const target=editableTarget(candidate);
      if(!target || !same(target.correction||null,before)) throw Error('Die Leistung wurde zwischenzeitlich geändert. Bitte den Stand prüfen.');
      target.correction=clone(next);
    })
  });
  const unregister=actions.register(editor);
  async function guarded(fn,saveFirst=true){
    if(busy || disposed || root.querySelector('dialog') || !actions.active()) return false;
    const previous=document.activeElement;
    let blocked=false,focusAfter;
    busy=true;
    root.inert=true;
    try{
      if(saveFirst && !await editor.finish()){
        blocked=true;
        if(!disposed) status.scrollIntoView?.({block:'nearest'});
        return false;
      }
      if(disposed || !actions.active()) return false;
      await fn(node=>{focusAfter=node;});
      return true;
    }catch(error){notify(errorText(error),true);status.scrollIntoView?.({block:'nearest'});return false;}
    finally{
      busy=false;root.inert=false;
      if(!disposed && actions.active()){
        if(blocked) editor.focus();
        else if(focusAfter) focusAfter.focus();
        else if(previous?.isConnected && document.activeElement===document.body) previous.focus({preventScroll:true});
      }
    }
  }
  const back=()=>guarded(()=>actions.back(course.id,assessment?.id));
  function cancel(event){
    if(event.target!==container) return;
    if(event.cancelable!==false) event.preventDefault();
    return back();
  }
  function onNativeClose(event){
    // Repeated Escape can close the dialog despite cancel. Never start a second save.
    if(event.target!==container || container.open || disposed) return;
    if(actions.restoreDialog() && !busy) editor.focus();
  }
  if(actions.embedded){
    title.id='exam-dialog-title';
    button(header,'Schließen',back);
    container.addEventListener('cancel',cancel);
    container.addEventListener('close',onNativeClose);
    container.addEventListener('keydown',cycleDialogFocus);
  }else{
    const reset={mode:'course',studentId:null,taskId:'',selected:null};
    const courseSelect=select(chooser,'Kurs oder Klasse',courses.map(c=>[c.id,c.name+(c.archivedAt?' · Archiv':'')]),course?.id,
      async id=>{if(!await guarded(()=>actions.navigate({...reset,courseId:id,assessmentId:null}))) courseSelect.value=course.id;});
    const examSelect=select(chooser,'Schriftliche Leistung',[['','Bitte auswählen'],...assessments.map(a=>
      [a.id,a.title+(written(a)?'':' · bestehender Bogen ohne schriftliche Zuordnung')+' · '+(a.date||'ohne Datum')])],assessment?.id,
      async id=>{if(!await guarded(()=>actions.navigate({...reset,courseId:course.id,assessmentId:id}))) examSelect.value=assessment?.id||'';});
    if(!assessment && assessments.length) examSelect.classList.add('exam-required');
    if(course && !archived) button(chooser,'Zur Notentabelle',back);
  }
  header.appendChild(guidance.control);
  function dispose(){
    disposed=true;
    editor.dispose();
    unregister();
    if(actions.embedded){
      container.removeEventListener('cancel',cancel);
      container.removeEventListener('close',onNativeClose);
      container.removeEventListener('keydown',cycleDialogFocus);
    }
    for(const dialog of root.querySelectorAll('dialog')) cancelDialogs.get(dialog)?.();
  }
  if(!assessment){
    if(!assessments.length) el('p',body,'Hier ist noch keine passende Leistung vorhanden. Lege sie in der Notentabelle an.');
    return dispose;
  }
  const participants=new Set((course.enrollments||[]).filter(e=>!e.withdrawn).map(e=>e.studentId));
  const indexRows=()=>new Map((sheet?.rows||[]).map(r=>[r.studentId,r]));
  let rowsById=indexRows();
  const people=state.students.filter(s=>participants.has(s.id)||rowsById.has(s.id))
    .sort((a,b)=>name(a).localeCompare(name(b),'de'));
  const labels=personLabels(people);
  const displayName=s=>labels.get(s.id);
  const suggestion=()=>suggestProfile(course,phase);
  const rowFor=id=>rowsById.get(id)||createRow(id);
  const context=s=>({course,assessment:{...assessment,correction:sheet},student:s,settings});
  const invalidFields=new Map();
  function progressIndicator(parent){
    const display=el('div',parent,null,'exam-progress');
    const track=el('div',display,null,'exam-progress-track');
    track.setAttribute('aria-hidden','true');
    const acceptedBar=el('span',track,null,'exam-progress-accepted');
    const completeBar=el('span',track,null,'exam-progress-complete');
    const caption=el('span',display,null,'exam-progress-text');
    caption.setAttribute('aria-live','polite');
    caption.setAttribute('aria-atomic','true');
    const width=(count,total)=>(total?100*count/total:0)+'%';
    return ()=>{
      const {total,complete,accepted,openIds}=examProgress({course,assessment,settings,people,sheet,invalidIds:invalidFields.values()});
      const transferred=accepted===1?'1 Note':accepted+' Noten';
      const text=complete+' von '+total+' korrigiert · '+transferred+' übernommen';
      if(caption.textContent!==text){
        acceptedBar.style.width=width(accepted,total);
        completeBar.style.width=width(complete-accepted,total);
        caption.textContent=text;
      }
      return openIds;
    };
  }
  function edit(next,confirmedLoss=false){
    const checked=changeSheet(sheet||createSheet(next.profile),next,confirmedLoss);
    if(checked.errors.length){
      notify(checked.errors.join(' '),true);
      return false;
    }
    sheet=checked.sheet;
    rowsById=indexRows();
    editor.update(sheet);
    if(invalidFields.size) editor.block('Bitte die markierten Eingaben korrigieren.');
    return true;
  }
  function updateRow(id,changes){
    const row={...rowFor(id),...changes};
    const rows=rowsById.has(id)?sheet.rows.map(r=>r.studentId===id?row:r):[...sheet.rows,row];
    return edit({...sheet,rows});
  }
  function redraw(changes={}){
    Object.assign(view,changes);
    body.replaceChildren();
    actionsRow.replaceChildren();
    renderBody();
  }
  function switchView(changes,focusOpen=false){
    return guarded(focus=>{
      guidance.reset();
      redraw(changes);
      if(focusOpen) focus(body.querySelector('.exam-required')||body.querySelector('[data-task]'));
      else if(changes.studentId) focus(body.querySelector('.exam-person'));
      else if(changes.mode) focus(body.querySelector('[aria-pressed="true"]'));
      else if('taskId' in changes) focus(body.querySelector('select'));
    });
  }
  function renderBody(){
    const tabs=el('div',body,null,'exam-tabs');
    if(!archived) for(const [mode,label] of [['setup','Einrichten'],['course','Kursübersicht'],['individual','Einzelkorrektur']]){
      const b=button(tabs,label,()=>switchView({mode}));
      b.disabled=!sheet && mode!=='setup';
      b.setAttribute('aria-pressed',String((sheet?view.mode:'setup')===mode));
    }
    if(!actions.embedded) el('h3',body,assessment.title+' · '+(phase||course.subject||course.name));
    if(!sheet) return setup();
    const p=sheet.profile;
    if(!archived && !written(assessment)) el('p',body,'Du kannst diesen Bogen weiter bearbeiten. Ohne aktive schriftliche Zuordnung kannst du keine Noten übernehmen.');
    el('small',tabs,profileName(p)+' · Fach '+(100-p.languageWeight)+' % · Sprache '+p.languageWeight+' % · '+show(p.step)+' BE je Schritt');
    if(archived){el('p',body,'Archiv · Schreibgeschützt');return archiveList();}
    if(view.mode==='setup') return setup();
    if(!sheet.tasks.length){
      progressIndicator(body)();
      tabs.querySelector('button').classList.add('primary');
      el('p',body,'Lege unter „Einrichten“ zunächst Aufgaben und erreichbare BE fest.');
      return archiveList();
    }
    if(!people.length){
      progressIndicator(body)();
      el('p',body,'In diesem Kurs sind noch keine Personen eingetragen.');
      return;
    }
    if(!p.reviewed && p.kind!=='berlin'){
      tabs.querySelector('button').classList.add('primary');
      el('p',body,'Bitte das eigene Schema unter „Einrichten“ prüfen und bestätigen.','exam-error');
    }
    if(view.mode==='individual') individual(); else grid();
    const notes=el('details',body,null,'exam-notes');
    el('summary',notes,'BE-Farben und Speicherung');
    legend(notes);
    el('small',notes,'Eingaben werden automatisch im Bogen gespeichert. Erst die Übernahme trägt die Note in die Notentabelle ein.');
  }
  function setup(){
    const form=el('div',body,null,'exam-setup');
    const base=sheet || createSheet(suggestion());
    const newTask=n=>({id:generateId('task'),title:String(n),max:null});
    let tasks=sheet?clone(base.tasks):[newTask(1)],p=clone(base.profile);
    function dirty(rebuild=false){
      editor.block(setupHint);
      // When rebuilding, draw() updates guidance on the new submit button.
      if(rebuild) draw();else guideSetup();
    }
    const removedTasks=()=>base.tasks.filter(t=>!tasks.some(x=>x.id===t.id));
    const lossCount=removed=>base.rows.reduce((n,r)=>n+removed.filter(t=>r.points[t.id]!=null).length,0);
    const candidate=()=>({...base,profile:{...p,reviewed:true},tasks:clone(tasks)});
    function guideSetup(){
      const missing=tasks.findIndex(t=>!(t.max>0) || !t.title.trim());
      if(!tasks.length) return guidance.update({key:'empty',text:'Füge eine Aufgabe hinzu.'});
      if(missing>=0) return guidance.update({key:'missing',text:'Ergänze Titel und maximale BE für Aufgabe '+(missing+1)+'.'});
      const check=changeSheet(base,candidate());
      if(check.lossCount) return guidance.update({key:'loss',text:'Beim Übernehmen gehen eingetragene Aufgabenwerte verloren.'});
      if(check.errors.length) return guidance.update({key:'invalid',text:check.errors[0]});
      const target=actionsRow.querySelector('.exam-start');
      guidance.update({key:'setup',text:'Prüfe die Angaben und wähle „'+target.textContent+'“.',target});
    }
    function draw(){
      form.replaceChildren();
      actionsRow.replaceChildren();
      el('h3',form,'Aufgaben und Teilaufgaben');
      el('p',form,'Trage je Aufgabe die maximalen BE ein. Mit Enter im BE-Feld fügst du am Ende eine weitere Aufgabe hinzu.');
      const total=el('strong',form);
      const sum=()=>{total.textContent='Erreichbar · '+show(tasks.reduce((n,t)=>n+(t.max||0),0))+' BE';};
      sum();
      const maxima=[];
      function addTask(){
        tasks.push(newTask(tasks.length+1));dirty(true);
        const input=form.querySelectorAll('.exam-task-max')[tasks.length-1];
        if(!busy) input.focus();
        return input;
      }
      tasks.forEach((task,i)=>{
        const line=bar(form);
        field(line,'Aufgabe',task.title,v=>{task.title=v;dirty();});
        const max=field(line,'Maximale BE',task.max,(v,input)=>{
          task.max=number(v);input.classList.toggle('exam-required',!(task.max>0));dirty();sum();
        },'number');
        max.classList.add('exam-task-max');
        max.classList.toggle('exam-required',!(task.max>0));
        maxima.push(max);
        max.addEventListener('keydown',event=>{
          if(event.key!=='Enter' || event.isComposing) return;
          event.preventDefault();
          if(!max.reportValidity() || !(task.max>0)) return;
          if(maxima[i+1]) maxima[i+1].focus();else addTask();
        });
        max.min=p.step;max.step=p.step;
        for(const [delta,label] of [[-1,'↑'],[1,'↓']]){
          const b=button(line,label,()=>{tasks.splice(i,1);tasks.splice(i+delta,0,task);dirty(true);});
          b.disabled=!tasks[i+delta];b.setAttribute('aria-label',task.title+(delta<0?' nach oben':' nach unten'));
        }
        button(line,'Entfernen',()=>{tasks.splice(i,1);dirty(true);},'danger');
      });
      button(form,'Aufgabe hinzufügen',addTask,tasks.length?'':'primary');
      el('h3',form,'Bewertungsprofil');
      if(upper) el('p',form,'Berlin · Biologie, Chemie und Physik ab Q1 vorgeschlagen. Spätestens ab Q3 die Abiturmaßstäbe beachten. Prüfe bei Abweichungen die geltenden Fachvorgaben.');
      const controls=bar(form);
      if(upper && p.kind!=='berlin') button(controls,'Berliner Profil wiederherstellen',()=>{
        p=suggestProfile({...course,subject:'Biologie'},'Q1');dirty(true);
      });
      if(p.kind==='berlin') button(controls,'Eigenes Schema anpassen',()=>{p={...p,kind:'custom',reviewed:false};dirty(true);});
      const custom=p.kind!=='berlin';
      if(custom){
        const w=field(controls,'Sprache in %',p.languageWeight,v=>{p.languageWeight=number(v);dirty();},'number');
        w.min=0;w.max=99;
        select(controls,'BE-Schritt',[[1,'1'],[0.5,'0,5']],p.step,v=>{p.step=Number(v);dirty(true);});
        if(upper){
          select(controls,'Rundung',[['nearest','Ab 0,5 aufrunden'],['up','Aufrunden'],['down','Abrunden']],p.rounding,v=>{p.rounding=v;dirty();});
          check(controls,'Bei 0 Fach-NP auf 1 NP begrenzen',p.cap,v=>{p.cap=v;dirty();});
        }
      }else el('p',form,'Ganze BE · 90 % Fach und 10 % Sprache · ab 0,5 aufrunden · höchstens 1 NP bei 0 Fach-NP');
      const key=el('details',form);
      key.open=custom;
      el('summary',key,'Notenschlüssel · Mindestanteile in Prozent');
      const limits=el('div',key,null,'exam-limits');
      labelsFor(p).forEach((label,i)=>{
        const input=field(limits,String(label)+' ab',p.thresholds[i],v=>{p.thresholds[i]=number(v);dirty();},'number');
        input.min=0;input.max=100;input.step='any';input.disabled=!custom;
      });
      if(custom) el('p',form,'Prüfe Notenschlüssel und Gewichtung. Mit der Übernahme bestätigst du das Schema für diese Leistung.');
      button(actionsRow,'Änderungen verwerfen',()=>{editor.update(sheet);guidance.reset();redraw({mode:'setup'});},'danger');
      const submit=button(actionsRow,custom?'Schema bestätigen und starten':'Einrichtung übernehmen',()=>guarded(async focus=>{
        if(!sheet && !tasks.length){focus(addTask());return;}
        const missing=tasks.findIndex(t=>!(t.max>0));
        if(missing>=0){notify('Gib die maximalen BE der Aufgabe ein.',true);focus(maxima[missing]);return;}
        const removed=removedTasks();
        const count=lossCount(removed);
        if(count && (!await confirmExamList(body,count+' eingetragene Aufgabenwerte endgültig entfernen?','Werte entfernen') ||
          disposed || !actions.active())) return;
        const rows=base.rows.map(r=>({...r,points:Object.fromEntries(Object.entries(r.points).filter(([id])=>tasks.some(t=>t.id===id)))}));
        if(edit({...candidate(),rows},!!count)){
          guidance.reset();
          redraw({mode:'course',taskId:''});
          await editor.finish();
          focus(body.querySelector('[aria-pressed="true"]'));
          if(!disposed) title.scrollIntoView?.({block:'start'});
        }else status.scrollIntoView?.({block:'nearest'});
      },false),'primary');
      submit.classList.add('exam-start');
      guideSetup();
    }
    draw();
  }
  function legend(parent){
    const p=sheet.profile,labels=labelsFor(p);
    const line=el('div',parent,null,'exam-legend');
    const minima=upper?[13,10,7,5,0]:['1-','2-','3-','4-','6'];
    ['green','lightgreen','yellow','orange','red'].forEach((band,i)=>{
      const index=labels.indexOf(minima[i]);
      el('span',line,'ab '+show(p.thresholds[index])+' %','exam-'+band);
    });
    el('span',line,'Leer = offen');
  }
  function point(parent,s,task,refresh,index){
    const value=rowFor(s.id).points[task.id];
    const maximum='/ '+show(task.max)+' BE';
    const individual=index!==undefined;
    if(individual){
      el('small',parent,String(index+1).padStart(2,'0'));
      el('strong',parent,task.title);
    }
    const input=field(parent,individual?'':task.title+' '+maximum,value,(_,box)=>{
      const n=number(box.value);
      const band=taskBand(n,task.max,sheet.profile);
      const bad=box.validity.badInput || band.errors.length>0;
      box.setAttribute('aria-invalid',String(bad));
      if(bad){
        invalidFields.set(box,s.id);
        editor.block('BE zwischen 0 und '+show(task.max)+' im gewählten Schritt eingeben.');
        box.title=hint.textContent='BE prüfen';box.className='exam-invalid';refresh();return;
      }
      invalidFields.delete(box);
      if(updateRow(s.id,{points:{...rowFor(s.id).points,[task.id]:n}})){paint(n);refresh();}
    },'number');
    input.min=0;input.max=task.max;input.step=sheet.profile.step;
    input.setAttribute('aria-label',displayName(s)+' · '+task.title+' von '+show(task.max)+' BE');
    input.dataset.task=task.id;
    if(individual) el('small',parent,maximum);
    const hint=el('small',parent);
    function paint(n){
      const {band,share}=taskBand(n,task.max,sheet.profile);
      input.className=n==null?'exam-required':'exam-'+band;
      hint.textContent=n==null?'offen':(share*100).toLocaleString('de-DE',{maximumFractionDigits:2})+' %';
      input.title=hint.textContent;
    }
    paint(value);
    return input;
  }
  function language(parent,s,refresh){
    if(!sheet.profile.languageWeight) return;
    const input=select(parent,'Sprachnote',[['','offen'],...labelsFor(sheet.profile).map(v=>[v,String(v)])],rowFor(s.id).language,
      v=>{updateRow(s.id,{language:v===''?null:upper?Number(v):v});input.classList.toggle('exam-required',v==='');refresh();});
    input.classList.toggle('exam-required',rowFor(s.id).language==null);
    return input;
  }
  function summary(parent,s,separateGrades=false){
    let calculated,tableGrade;
    const statusText=separateGrades?el('small',parent,null,'exam-badge'):null;
    const box=separateGrades?el('div',parent,null,'exam-score'):parent;
    const mark=value=>show(value)+(upper && value!=null?' NP':'');
    if(separateGrades){
      el('strong',box,displayName(s),'exam-score-name');
      const grades=el('dl',box,null,'exam-grade-comparison');
      const draft=el('div',grades,null,'exam-grade-calculated');
      el('dt',draft,'Berechnetes Ergebnis');
      calculated=el('dd',draft);
      const table=el('div',grades,null,'exam-grade-table');
      el('dt',table,'In der Notentabelle');
      tableGrade=el('dd',table);
    }
    const line=el('div',box,null,'exam-summary');
    const badge=statusText||el('small',parent,null,'exam-badge');
    return ()=>{
      const current=assessment.scores?.[s.id];
      const validGrade=current?.status===SCORE_STATUS.VALID && String(current.valueRaw??'').trim();
      const tableValue=validGrade?current.valueRaw:null;
      if(tableGrade) tableGrade.textContent=mark(tableValue);
      if([...invalidFields.values()].includes(s.id)){
        if(calculated) calculated.textContent=mark(null);
        line.textContent='Ergebnis offen · BE prüfen';
        badge.textContent='BE prüfen';
        badge.classList.remove('exam-ready');
        return {r:{final:null,raw:null},pending:false,accepted:false};
      }
      const row=rowFor(s.id),r=evaluate(sheet,row,settings),diff=compareRow(context(s),row);
      const excluded=!participants.has(s.id)?'Abgemeldet':
        isAssessmentNotScheduledForStudent(course,assessment,s.id,settings)?'Nicht vorgesehen':
        current?.status===SCORE_STATUS.MISSING?'Fehlt':current?.status===SCORE_STATUS.EXCUSED?'Entschuldigt':'';
      if(calculated) calculated.textContent=mark(r.final);
      line.textContent=show(r.total)+' / '+show(r.max)+' BE'+(r.open.length?' · vorläufig':'')+
        ' · Fach '+show(r.subject)+(r.raw!=null?' · gewichtet '+show(r.raw):'')+
        (r.capped?' · auf 1 NP begrenzt':'')+
        (separateGrades?'':' · Ergebnis '+show(r.final)+' · Tabelle '+show(tableValue));
      badge.textContent=(excluded && excluded+' · keine Übernahme') || r.errors.join(' ') || (diff.cellChanged?'Tabellennote abweichend':diff.gradeChanged?'Korrektur geändert':
        diff.accepted?'Übernommen'+(diff.feedbackChanged?' · Feedback geändert':''):r.final==null?'Noch offen':'Bereit zur Übernahme');
      const activeCategory=settings.categories.some(c=>c.id===assessment.categoryId && c.active!==false);
      const complete=!excluded && sheet.profile.reviewed && r.final!=null;
      const eligible=complete && written(assessment);
      const accepted=complete && (eligible || (!upper && activeCategory)) &&
        diff.accepted && !diff.gradeChanged && !diff.cellChanged;
      let pending=eligible && (!accepted || diff.feedbackChanged);
      if(eligible && accepted && !pending){
        try {
          pending=!sameExamData(row.lastAccepted,snapshotFor(context(s),row,row.lastAccepted.instant));
          if(pending) badge.textContent='Angaben im Gutachten geändert';
        } catch(error) {
          badge.textContent=errorText(error);
          return {r,pending:false,accepted:false};
        }
      }
      if(!excluded && !r.errors.length && r.open.length) badge.textContent='Offen · '+r.open.join(', ');
      badge.classList.toggle('exam-ready',accepted);
      const overwrite=pending && !accepted && (diff.cellChanged || current?.valueNumeric!=null || !!String(current?.valueRaw??'').trim());
      return {r,pending,accepted,overwrite,excluded,needsDecision:!excluded && !upper && r.raw!=null && r.final==null};
    };
  }
  function grid(){
    if(view.taskId && !sheet.tasks.some(t=>t.id===view.taskId)) view.taskId='';
    const controls=bar(body);
    const refreshProgress=progressIndicator(controls);
    select(controls,'Aufgabenansicht',[['','Alle Aufgaben'],...sheet.tasks.map(t=>[t.id,t.title])],view.taskId,
      (id,input)=>switchView({taskId:id}).then(ok=>{if(!ok) input.value=view.taskId||'';}));
    const selected=new Set(view.selected);
    const scope=()=>selected.size?people.filter(s=>selected.has(s.id)):people;
    const printGroup=button(actionsRow,'',()=>print(scope(),'batch'),'exam-print');
    const group=button(actionsRow,'',()=>transfer(scope().map(s=>s.id)),'exam-transfer');
    el('small',body,'Die Auswahl gilt für Übernahme und Sammeldruck. Ohne Auswahl wird der ganze Kurs geprüft. Enter wechselt zur nächsten Person, Umschalt+Enter zurück.');
    if([...selected].some(id=>!labels.has(id))){
      el('small',controls,'Mindestens eine ausgewählte Person ist nicht mehr in der Liste und wird ausgelassen.');
      button(controls,'Auswahl zurücksetzen',()=>switchView({selected:null}));
    }
    const ready=new Set(),accepted=new Set(),overwrite=new Set(),decisions=new Set();
    const missingLanguages=new Map();
    function highlight(){
      const inScope=id=>!selected.size || selected.has(id);
      const pending=!invalidFields.size && [...ready].some(inScope);
      const printable=[...accepted].some(inScope);
      const transferLabel=selected.size?'Auswahl übernehmen ('+selected.size+')':'Vollständige Noten übernehmen';
      const printLabel=selected.size?'Sammeldruck · Auswahl ('+selected.size+')':'Sammeldruck · alle ('+people.length+')';
      if(group.textContent!==transferLabel) group.textContent=transferLabel;
      if(printGroup.textContent!==printLabel) printGroup.textContent=printLabel;
      group.classList.toggle('primary',pending);
      printGroup.classList.toggle('primary',!pending && printable && !invalidFields.size);
      if(invalidFields.size || !sheet.profile.reviewed) return guidance.update({key:'invalid',text:'Prüfe die markierten Angaben.'});
      if([...decisions].some(inScope)) return guidance.update({key:'decision',text:'Wähle den Namen, um die Endnote festzusetzen.'});
      if(pending && [...overwrite].some(inScope)) return guidance.update({key:'overwrite',text:'Prüfe vor der Übernahme die vorhandenen Tabellennoten.'});
      const missing=[...missingLanguages.keys()].filter(inScope);
      if(missing.length===1){
        const id=missing[0];
        return guidance.update({key:'language',text:'Sprachnote fehlt für '+labels.get(id)+'.',target:missingLanguages.get(id)});
      }
      if(missing.length>1) return guidance.update({key:'languages',text:'Ergänze die fehlenden Sprachnoten.'});
      if(pending) return guidance.update({key:'group',text:'Prüfe die vollständigen Noten vor der Übernahme.',target:group});
      if(printable) return guidance.update({key:'batch',text:'Bestätigte Gutachten sind für den Sammeldruck bereit.',target:printGroup});
      guidance.update({key:'course',text:'Wähle einen Namen für die Einzelkorrektur.'});
    }
    const scroll=el('div',body,null,'exam-scroll');
    const table=el('table',scroll);
    const head=el('tr',el('thead',table)),tasks=sheet.tasks.filter(t=>!view.taskId||t.id===view.taskId);
    for(const text of ['Auswahl und Name',...tasks.map(t=>t.title),...(sheet.profile.languageWeight?['Sprache']:[]),'Bewertung']) el('th',head,text);
    const rows=el('tbody',table);
    for(const s of people){
      const tr=el('tr',rows),person=el('td',tr);
      check(person,'Auswählen',selected.has(s.id),v=>{
        if(v) selected.add(s.id);else selected.delete(s.id);
        view.selected=[...selected];
        highlight();
      });
      const open=button(person,displayName(s),()=>switchView({mode:'individual',studentId:s.id}));
      const changed=()=>{refresh();highlight();refreshProgress();};
      for(const task of tasks) point(el('td',tr),s,task,changed);
      const languageField=sheet.profile.languageWeight && language(el('td',tr),s,changed);
      const summarize=summary(el('td',tr),s);
      function refresh(){
        const info=summarize();
        if(info.pending) ready.add(s.id);else ready.delete(s.id);
        if(info.accepted) accepted.add(s.id);else accepted.delete(s.id);
        if(info.overwrite) overwrite.add(s.id);else overwrite.delete(s.id);
        if(info.needsDecision) decisions.add(s.id);else decisions.delete(s.id);
        if(languageField && !info.excluded && info.r.subject!=null && info.r.language==null && !info.r.errors.length){
          missingLanguages.set(s.id,languageField);
        }else missingLanguages.delete(s.id);
        open.classList.toggle('primary',!!info.needsDecision);
      }
      refresh();
    }
    highlight();
    refreshProgress();
    table.addEventListener('keydown',event=>{
      const task=event.target.dataset.task;
      if(event.key!=='Enter'||!task) return;
      event.preventDefault();
      const column=Array.from(table.querySelectorAll('input[data-task]')).filter(n=>n.dataset.task===task);
      const next=column[column.indexOf(event.target)+(event.shiftKey?-1:1)];
      if(next){next.focus();next.select();}
    });
  }
  function individual(){
    const s=people.find(x=>x.id===view.studentId)||people[0],i=people.indexOf(s);
    const nav=bar(body);
    nav.classList.add('exam-person-nav');
    button(nav,'Zurück',()=>switchView({studentId:people[i-1].id})).disabled=i===0;
    const person=select(nav,'Person',people.map(x=>[x.id,displayName(x)]),s.id,(id,input)=>switchView({studentId:id}).then(ok=>{if(!ok) input.value=s.id;}));
    person.className='exam-person';
    person.setAttribute('aria-label','Person');
    button(nav,'Weiter',()=>switchView({studentId:people[i+1].id})).disabled=i===people.length-1;
    el('small',nav,(i+1)+' / '+people.length);
    const refreshProgress=progressIndicator(nav);
    const layout=el('div',body,null,'exam-individual');
    const inputs=el('section',layout);
    el('h4',inputs,'Aufgaben');
    const points=el('div',inputs,null,'exam-points');
    sheet.tasks.forEach((task,index)=>point(el('div',points),s,task,()=>refresh(),index));
    if(sheet.profile.languageWeight) el('h4',inputs,'Sprachliche Darstellung');
    const lang=bar(inputs);
    const languageField=language(lang,s,()=>refresh());
    if(sheet.profile.languageWeight && upper){
      button(lang,'Sprachmatrix öffnen',()=>{
        if(invalidFields.size){editor.focus();return;}
        matrix(s);
      },'exam-print');
      check(lang,'Ausgewählte Sprachtexte mitdrucken',rowFor(s.id).release,v=>{updateRow(s.id,{release:v});refresh();});
      for(const [key,item] of Object.entries(rowFor(s.id).matrix)) if(item) el('p',inputs,criteria[key]+' · '+item.text);
    }
    const result=el('section',layout);
    el('h4',result,'Bewertung und Gutachten');
    const summarize=summary(result,s,true);
    let choice=null;
    if(!upper && sheet.profile.languageWeight){
      choice=select(result,'Endnote festsetzen',[['','Bitte wählen'],...selectableFinalLabels(settings).map(x=>[x,x])],'',value=>{
        try{updateRow(s.id,value?confirmGrade(sheet,rowFor(s.id),settings,value):{decision:null});}
        catch(e){notify(errorText(e),true);}
        refresh();
      });
    }
    field(result,'Individuelle Rückmeldung · optional',rowFor(s.id).comment,v=>{updateRow(s.id,{comment:v});refresh(false);},'textarea');
    if(rowFor(s.id).lastAccepted) button(result,'Letzten bestätigten Stand drucken',()=>print([s],'history'),'exam-print exam-history');
    let openId;
    const jump=button(actionsRow,'Nächste offene Arbeit',()=>openId && switchView({studentId:openId},true),'exam-next-open');
    const printOne=button(actionsRow,'Gutachten drucken',()=>print([s],'single'),'exam-print');
    const accept=button(actionsRow,'Note übernehmen',()=>accept.getAttribute('aria-disabled')!=='true' && transfer([s.id]),'exam-transfer');
    const next=people[i+1] && button(actionsRow,'Übernehmen und weiter',()=>next.getAttribute('aria-disabled')!=='true' && transfer([s.id],people[i+1].id),'exam-transfer');
    function refresh(gradeChanged=true){
      const info=summarize();
      const valid=!invalidFields.size;
      if(gradeChanged) openId=nextOpen(people,refreshProgress(),s.id);
      jump.disabled=!valid || openId===null;
      if(choice){
        choice.value=info.r.final??'';
        choice.disabled=!valid || info.r.raw==null;
        choice.classList.toggle('exam-required',!choice.disabled && info.r.final==null);
      }
      accept.classList.toggle('primary',valid && info.pending && !next);
      accept.classList.toggle('exam-alternative',!!next && valid && info.pending);
      if(next) next.classList.toggle('primary',valid && info.pending);
      printOne.classList.toggle('primary',valid && info.accepted && !info.pending);
      accept.setAttribute('aria-disabled',String(!valid || !info.pending));
      if(next) next.setAttribute('aria-disabled',String(!valid || !(info.pending || (info.accepted && written(assessment)))));
      printOne.disabled=!valid;
      printOne.title=info.accepted?'Aktuelles Gutachten drucken':'Entwurf drucken';
      if(!valid || info.r.errors?.length) return guidance.update({key:'invalid',text:'Prüfe die markierten Eingaben.'});
      if(info.excluded || !sheet.profile.reviewed) return guidance.update({key:'blocked',text:info.excluded?'Für diese Arbeit ist keine Übernahme möglich.':'Prüfe das Schema unter „Einrichten“.'});
      const missing=sheet.tasks.find(t=>rowFor(s.id).points[t.id]==null);
      if(missing) return guidance.update({key:'points',text:'Trage die BE für „'+missing.title+'“ ein.'});
      if(languageField && rowFor(s.id).language==null) return guidance.update({key:'language',text:'Sprachnote fehlt. Wähle die Note für die sprachliche Darstellung.',target:languageField});
      if(info.needsDecision) return guidance.update({key:'decision',text:'Setze die Endnote fest.',target:choice});
      if(info.overwrite) return guidance.update({key:'overwrite',text:'Prüfe vor der Übernahme die bisherige Tabellennote.'});
      if(info.accepted && info.pending) return guidance.update({key:'feedback',text:'Der Druck verwendet die aktuelle Rückmeldung. Eine erneute Übernahme aktualisiert den bestätigten Stand.'});
      if(info.accepted) return guidance.update({key:'print',text:'Note übernommen. Du kannst jetzt das Gutachten drucken.',target:printOne},gradeChanged);
      if(info.pending) return guidance.update({key:'accept',text:'Alles vollständig. Wähle „'+(next||accept).textContent+'“.',target:next||accept});
      guidance.update({key:'draft',text:'Du kannst den Entwurf drucken.'});
    }
    refresh();
  }
  function matrix(s){
    const dialog=el('dialog',body,null,'exam-matrix');
    dialog.setAttribute('aria-label','Sprachliche Darstellung');
    dialog.addEventListener('keydown',cycleDialogFocus);
    const choices=clone(rowFor(s.id).matrix);
    let dirty=false;
    function track(){
      const row=rowFor(s.id);
      const changed=!sameExamData(choices,row.matrix) || number(score.value)!==row.language;
      if(changed===dirty) return;
      dirty=changed;
      editor.block(dirty?'Sprachmatrix bitte übernehmen oder abbrechen.':'');
    }
    function close(){
      cancelDialogs.delete(dialog);
      if(dirty && !disposed) editor.block('');
      dialog.close?.();
      dialog.remove();
    }
    cancelDialogs.set(dialog,close);
    el('h3',dialog,'Sprachliche Darstellung · '+displayName(s));
    el('p',dialog,'Wähle je Bereich höchstens eine Beschreibung. Erneutes Anklicken hebt die Auswahl auf. Die Sprachnote vergibst du selbst. Fachliche Fehler zählen im Fachteil.');
    const columns=el('div',dialog,null,'exam-columns');
    for(const [key,label] of Object.entries(criteria)){
      const col=el('div',columns);
      el('h4',col,label);
      const buttons=LANGUAGE_MATRIX[key].map(item=>{
        const b=button(col,item.band+' NP · '+item.text,()=>{
          if(choices[key]?.band===item.band) delete choices[key];else choices[key]=item;
          track();
          for(const [node,band] of buttons) node.setAttribute('aria-pressed',String(choices[key]?.band===band));
        });
        b.setAttribute('aria-pressed',String(choices[key]?.band===item.band));
        return [b,item.band];
      });
    }
    const controls=bar(dialog);
    const score=select(controls,'Sprachnote',[['','offen'],...labelsFor(sheet.profile).map(v=>[v,String(v)])],rowFor(s.id).language,track);
    button(controls,'Abbrechen',close);
    button(controls,'Übernehmen',()=>{
      if(updateRow(s.id,{matrix:choices,language:number(score.value)})){dirty=false;close();redraw();}
    },'primary');
    dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
    dialog.showModal();
  }
  function transfer(ids,nextStudentId){
    return guarded(async()=>{
      const current=actions.read();
      const preview=previewTransfer(current,assessment.id,ids);
      const target=current.assessments.find(a=>a.id===assessment.id);
      const owner=current.courses.find(c=>c.id===preview.courseId);
      const config=getSettingsForCourse(owner,current);
      const changes=[],skipped=[],reasons=new Map();
      const skip=(label,reason)=>{
        skipped.push(label+' · '+reason);
        reasons.set(reason,(reasons.get(reason)||0)+1);
      };
      let confirm=view.mode!=='individual' || ids.length!==1;
      const navigate=notice=>reload({...view,...(nextStudentId?{studentId:nextStudentId,focusNext:true,guidanceStep:undefined}:{}),notice});
      for(const item of preview.items){
        const label=labels.get(item.studentId)||item.studentName;
        if(item.reason){skip(label,item.reason);continue;}
        const previous=item.row.lastAccepted;
        const student=current.students.find(s=>s.id===item.studentId);
        const ctx={course:owner,assessment:target,settings:config,student};
        const diff=compareRow(ctx,item.row);
        // Compare the entire printable record, ignoring only the time of acceptance.
        const next=previous && snapshotFor(ctx,item.row,previous.instant);
        if(previous && !diff.cellChanged && sameExamData(previous,next)){
          skip(label,'unverändert');
          continue;
        }
        const replace=item.overwrite && (!previous || diff.cellChanged || diff.gradeChanged || !sameExamData(item.cell,next.cell));
        if(replace) confirm=true;
        const notes=[];
        if(diff.cellChanged) notes.push('Tabelle weicht vom bestätigten Stand ab');
        if(replace) notes.push('überschreiben');
        if(diff.feedbackChanged) notes.push('Rückmeldung aktualisieren');
        const value=show(item.previous??item.cell?.valueNumeric)+' → '+show(item.next);
        changes.push({item,line:[label,value,...notes].join(' · ')});
      }
      if(!changes.length){
        const summary=skipped.length===1?skipped[0]:[...reasons].map(([reason,n])=>n+' × '+reason).join(' · ');
        const message=summary?'Keine Änderungen. '+summary:'Keine Personen ausgewählt.';
        if(nextStudentId && preview.items.length===1 && !preview.items[0].reason) navigate(message);
        else {notify(message);status.scrollIntoView?.({block:'nearest'});}
        return;
      }
      const count=changes.length===1?'1 Note':changes.length+' Noten';
      if(confirm){
        const message=owner.name+' · '+target.title+'\n\n'+count+' übernehmen?\n'+changes.map(c=>c.line).join('\n')+
          (skipped.length?'\n\nAusgelassen\n'+skipped.join('\n'):'')+'\n\nFestgesetzte Ergebnisse bitte prüfen.';
        if(!await confirmExamList(body,message,'Übernehmen') || disposed || !actions.active()) return;
      }
      // Keep the original preview inputs so applyTransfer still rejects stale approvals.
      const approved={...preview,items:changes.map(c=>c.item),studentIds:changes.map(c=>c.item.studentId)};
      await actions.commit(candidate=>{applyTransfer(candidate,approved,new Date().toISOString());});
      if(!disposed && actions.active()) navigate(count+' übernommen.');
    });
  }
  function archiveList(){
    for(const s of people){
      const row=sheet.rows.find(r=>r.studentId===s.id);
      if(!row) continue;
      const line=bar(body);
      if(archived) button(line,displayName(s)+' · Arbeitsstand ansehen und drucken',()=>print([s],'single'));
      if(row.lastAccepted) button(line,displayName(s)+' · Nachdruck',()=>print([s],'history'));
    }
  }
  function print(list,mode){
    return guarded(async()=>{
      const pages=[],skipped=[],assignments=[];
      // Reprints preserve the saved spelling, even after a change of name.
      const names=people.map(s=>new Set([name(s),examStudentName(s),rowFor(s.id).lastAccepted?.studentName].map(nameKey)));
      function printName(s,value){
        const index=people.indexOf(s);
        const key=nameKey(value);
        if(!names.some((variants,i)=>i!==index && variants.has(key))) return value;
        // Keep numbers distinct even if a real name already ends in the proposed suffix.
        let n=index+1;
        while(names.some(variants=>variants.has(key+' · bogen '+n))) n+=people.length;
        const mark='Bogen '+n;
        assignments.push(mark+' → '+displayName(s)+' (Druckname „'+value+'“)');
        return value+' · '+mark;
      }
      const school=actions.read().settings.schoolProfile;
      const items=mode==='history'?[]:previewTransfer(actions.read(),assessment.id,list.map(s=>s.id)).items;
      const excluded=new Set(items.filter(item=>!item.printEligible).map(item=>item.studentId));
      for(const s of list){
        const row=rowFor(s.id),history=row.lastAccepted;
        if(mode==='history'){
          if(!history) continue;
          if(history.release && (!row.release || !sheet.profile.languageWeight) &&
            !await confirmExamList(body,'Dieser frühere Stand enthält damals freigegebene Sprachtexte. Trotzdem nachdrucken?','Nachdrucken')) return;
          pages.push(reportPage({...history,studentName:printName(s,history.studentName)},'Bestätigter Stand · '+new Date(history.instant).toLocaleString('de-DE'),labelsFor(history.profile),school));
          continue;
        }
        const diff=compareRow(context(s),row),result=evaluate(sheet,row,settings);
        const draft=!diff.accepted||diff.gradeChanged||diff.cellChanged||result.final==null||excluded.has(s.id);
        if(mode==='batch' && draft){skipped.push(displayName(s));continue;}
        pages.push(reportPage({...row,result,tasks:sheet.tasks,profile:sheet.profile,studentName:printName(s,name(s)),
          courseName:course.name,assessmentTitle:assessment.title,date:assessment.date},draft?'Entwurf':'',labelsFor(sheet.profile),school));
      }
      if(!pages.length){
        notify('Keine bestätigten Gutachten für diese Auswahl. Einzelne Entwürfe kannst du in der Einzelkorrektur drucken.');
        status.scrollIntoView?.({block:'nearest'});
        return;
      }
      if(skipped.length && !await confirmExamList(body,'Ausgelassen werden\n'+skipped.join('\n')+'\nÜbrige Gutachten drucken?','Drucken')) return;
      if(assignments.length && !await confirmExamList(body,'Gleiche Namen im Kurs. Bitte die Zuordnung vor dem Druck prüfen und vertraulich notieren. Die Bogennummern gelten nur für diesen Druck.\n\n'+assignments.join('\n'),'Drucken')) return;
      if(disposed || !actions.active()) return;
      actions.print(printDocument(pages));
    });
  }
  renderBody();
  if(view.notice){notify(view.notice);delete view.notice;}
  if(view.focusNext){
    delete view.focusNext;
    // The host mounts the new view after this function returns.
    Promise.resolve().then(()=>{
      if(disposed || !root.isConnected) return;
      const first=body.querySelector('.exam-points input');
      if(!first) return;
      first.focus({preventScroll:true});
      first.select();
      first.scrollIntoView({block:'center'});
    });
  }
  return dispose;
}
