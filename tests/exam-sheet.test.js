const test=require('node:test');
const assert=require('node:assert/strict');
const {loadEsmGraph}=require('./harness/load-esm-graph');
const s=loadEsmGraph('src/domain/exam-sheet.js').exports;
const m=loadEsmGraph('src/domain/exam-marking.js').exports;
const lang=loadEsmGraph('src/domain/exam-language.js').exports;
test('Alle 18 freigegebenen Texte entsprechen der festen Entwurfstabelle',()=>{
  const spec=require('node:fs').readFileSync(require('node:path').join(__dirname,'../docs/superpowers/specs/2026-12-09-notentabelle-klausurkorrektur-design.md'),'utf8');
  const rows=spec.split(/\r?\n/).filter(line=>/^\| \d/.test(line)).slice(-6);
  assert.equal(rows.length,6);
  rows.forEach((line,i)=>{
    const [,band,...texts]=line.split('|').map(v=>v.trim());
    ['norms','expression','form'].forEach((key,j)=>{
      assert.deepEqual({...lang.LANGUAGE_MATRIX[key][i]},{band,text:texts[j],version:1});
    });
  });
});
test('Verlustwarnung zählt Null, Historie bleibt eigenständig und unverändert',()=>{
  const sheet=s.createSheet(m.suggestProfile({schemaMode:'uppersec',subject:'Physik'},'Q3'));
  sheet.tasks=[{id:'a',title:'1a',max:5},{id:'b',title:'1b',max:5}];
  const row={...s.createRow('one'),points:{a:0,b:4},language:9};
  sheet.rows=[row,s.createRow('two')];
  const ctx={course:{name:'K'},student:{firstName:'A',lastName:'B'},assessment:{title:'X',correction:sheet,scores:{}},settings:{}};
  row.lastAccepted=s.snapshotFor(ctx,row,'2026-12-09T12:00:00.000Z');
  ctx.assessment.scores.one=row.lastAccepted.cell;
  const before=JSON.stringify(sheet);
  const next={...sheet,tasks:sheet.tasks.slice(1)};
  assert.equal(s.changeSheet(sheet,next).lossCount,1);
  assert.equal(JSON.stringify(sheet),before);
  const changed=s.changeSheet(sheet,next,true).sheet;
  assert.equal(changed.rows[0].points.a,undefined);
  assert.equal(changed.rows[0].lastAccepted.points.a,0);
  sheet.tasks.reverse()[0].title='Neu';
  row.comment='Feedback';
  assert.equal(s.compareRow(ctx,row).gradeChanged,false);
  assert.equal(s.compareRow(ctx,row).feedbackChanged,true);
  row.points.a=1;
  delete ctx.assessment.scores.one;
  assert.ok(s.compareRow(ctx,row).gradeChanged && s.compareRow(ctx,row).cellChanged);
  assert.equal(s.validateSheet(sheet).length,0);
  row.lastAccepted.result.total++;
  assert.ok(s.validateSheet(sheet).length);
});

test('Rohprüfung schützt Referenzen und historischen Stand auch nach Vorlagenwechsel',()=>{
  const sheet=s.createSheet(m.suggestProfile({schemaMode:'uppersec',subject:'Biologie'},'Q1'));
  sheet.tasks=[{id:'a',title:'1a',max:5}];
  const row={...s.createRow('one'),points:{a:4},language:9,release:true,
    matrix:{norms:{...lang.LANGUAGE_MATRIX.norms[0],text:'Frühere Formulierung'}}};
  sheet.rows=[row];
  const ctx={course:{id:'k',name:'K',schemaMode:'uppersec',enrollments:[]},
    student:{id:'one',firstName:'A',lastName:'B'},
    assessment:{id:'exam',courseId:'k',title:'X',correction:sheet,scores:{}},settings:{}};
  const state={courses:[ctx.course],students:[ctx.student],assessments:[ctx.assessment]};
  row.lastAccepted=s.snapshotFor(ctx,row,'2026-12-09T12:00:00.000Z');
  row.release=false;
  row.matrix.norms.text='Heute';
  assert.equal(row.lastAccepted.matrix.norms.text,'Frühere Formulierung');
  assert.equal(s.validateRawCorrections(state).length,0);
  for(const damage of [
    c=>{c.version=2;},c=>{c.rows.push(c.rows[0]);},c=>{c.tasks[0].id='__proto__';},
    c=>{c.rows[0].studentId='unbekannt';},c=>{c.rows[0].points.b=0;},
    c=>{c.rows[0].lastAccepted.release=false;},c=>{c.rows[0].lastAccepted.instant='2026-02-31T12:00:00Z';},
    c=>{c.rows[0].lastAccepted.cell.valueRaw='1';},c=>{c.rows[0].matrix.norms.band='16';},
    c=>{c.rows[0].lastAccepted.other='privat';}
  ]){
    const damaged=JSON.parse(JSON.stringify(state));
    damage(damaged.assessments[0].correction);
    const errors=s.validateRawCorrections(damaged);
    assert.ok(errors.length);
    assert.doesNotMatch(errors.join(' '),/privat|Frühere/);
  }
  const muted={...sheet,profile:{...sheet.profile,kind:'custom',languageWeight:0}};
  const result=s.changeSheet(sheet,muted);
  assert.equal(result.errors.length,0);
  assert.equal(result.sheet.rows[0].language,9);
  const snapshot=s.snapshotFor({...ctx,assessment:{...ctx.assessment,correction:result.sheet}},row,'2026-12-09T13:00:00Z');
  assert.equal(snapshot.language,null);
  assert.equal(Object.keys(snapshot.matrix).length,0);
  const half={...sheet,profile:{...sheet.profile,kind:'custom',step:0.5},
    rows:[{...row,points:{a:3.5}}]};
  assert.ok(s.changeSheet(half,{...half,profile:sheet.profile}).errors.length);
  assert.ok(s.changeSheet(sheet,{...sheet,tasks:[{...sheet.tasks[0],max:3}]}).errors.length);
});

test('Entfernte Aufgaben verschwinden auch aus der Grundlage der aktuellen Festsetzung',()=>{
  const sheet=s.createSheet({...m.suggestProfile({schemaMode:'grades'}),reviewed:true,languageWeight:10});
  sheet.tasks=[{id:'a',title:'A',max:1}];
  const settings={gradeMapping:{'1+':1,'2':2}};
  sheet.rows=[m.confirmGrade(sheet,{...s.createRow('one'),points:{a:1},language:'2'},settings,'2')];
  const next=s.changeSheet(sheet,{...sheet,tasks:[]},true);
  assert.equal(next.errors.length,0);
  assert.equal(next.sheet.rows[0].decision,null);
});

test('Ein bestätigter Stand muss selbst wieder importierbar sein',()=>{
  const sheet=s.createSheet({...m.suggestProfile({schemaMode:'grades'}),reviewed:true});
  sheet.tasks=[{id:'a',title:'A',max:1}];
  const row={...s.createRow('one'),points:{a:1}};
  const ctx={course:{name:'K'},student:{firstName:'A'},assessment:{title:'X',correction:sheet},
    settings:{gradeMapping:{'1+':1,'2':-1}}};
  assert.throws(()=>s.snapshotFor(ctx,row,'2026-12-09T12:00:00Z'));
});
test('Eigene gültige Endzeichen einschließlich Null bleiben im Nachdruck nachvollziehbar',()=>{
  const sheet=s.createSheet({...m.suggestProfile({schemaMode:'grades'}),reviewed:true,languageWeight:10});
  sheet.tasks=[{id:'a',title:'A',max:1}];
  const settings={gradeMapping:{'1+':1,'2':2,'frei':0,'0':0,'6+':1,'unzulässig':-1}};
  assert.deepEqual(Array.from(m.selectableFinalLabels(settings)),['1+','2','0','frei']);
  const row=m.confirmGrade(sheet,{...s.createRow('one'),points:{a:1},language:'2'},settings,'frei');
  sheet.rows=[row];
  const ctx={course:{name:'K'},student:{firstName:'A'},assessment:{title:'X',date:'',correction:sheet},settings};
  row.lastAccepted=s.snapshotFor(ctx,row,'2026-12-09T12:00:00Z');
  assert.equal(row.lastAccepted.date,null);
  assert.equal(row.lastAccepted.cell.valueNumeric,0);
  assert.equal(row.lastAccepted.cell.valueRaw,'frei');
  delete settings.gradeMapping.frei;
  assert.equal(m.evaluate(sheet,row,settings).final,null);
  assert.equal(s.validateSheet(sheet).length,0);
  row.lastAccepted.decision.label='6+';
  assert.ok(s.validateSheet(sheet).length);
});
test('Bei 0 % Sprache zählt eine Änderung des verwendeten Sek-I-Rechenwerts',()=>{
  const sheet=s.createSheet({...m.suggestProfile({schemaMode:'grades'}),reviewed:true});
  sheet.tasks=[{id:'a',title:'A',max:1}];
  const row={...s.createRow('one'),points:{a:1}};
  const ctx={course:{name:'K'},student:{firstName:'A'},assessment:{title:'X',correction:sheet},
    settings:{gradeMapping:{'1+':1,'2':2}}};
  row.lastAccepted=s.snapshotFor(ctx,row,'2026-12-09T12:00:00Z');
  ctx.settings.gradeMapping['2']=3;
  assert.equal(s.compareRow(ctx,row).gradeChanged,false);
  ctx.settings.gradeMapping['1+']=0;
  assert.equal(s.compareRow(ctx,row).gradeChanged,true);
});
