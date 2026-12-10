'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {loadEsmGraph}=require('./harness/load-esm-graph.js');
test('merge maps correction identities and rejects conflicting private feedback or grades',()=>{
 const {mergeCorrection}=loadEsmGraph('src/transfer/exam-merge.js').exports;
 const target={correction:{tasks:[],rows:[{studentId:'b'}]},scores:{}};
 const source={correction:{tasks:[],rows:[{studentId:'old',comment:'A'}]},scores:{}};
 const ids=new Map([['old','a']]);
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 mergeCorrection(target,source,ids,same);
 mergeCorrection(target,source,ids,same);
 assert.equal(target.correction.rows.length,2);
 assert.equal(target.correction.rows[1].studentId,'a');
 source.correction.rows[0].comment='B';
 assert.throws(()=>mergeCorrection(target,source,ids,same),/Korrektur/);
 source.correction.rows[0].comment='A';
 target.scores.a={valueRaw:'0'};
 source.scores.old={valueRaw:'1'};
 assert.throws(()=>mergeCorrection(target,source,ids,same),/Korrektur/);
});
test('report isolates people, escapes feedback and respects language release and zero weight',()=>{
 const {reportPage}=loadEsmGraph('src/ui/exam-report.js').exports;
 const sheet={studentName:'Ada',courseName:'Kurs',assessmentTitle:'Test',date:'2026-12-01',
 tasks:[{id:'one',title:'1a',max:2}],points:{one:0},profile:{kind:'berlin',languageWeight:10,thresholds:[95,0]},
 result:{total:0,max:2,subject:0,language:15,raw:1.5,rounded:2,capped:true,final:1},
 matrix:{norms:{text:'Privater Text',band:'13–15'}},comment:'<script>test</script>',release:false};
 const html=reportPage(sheet,'Entwurf');
 assert.match(html,/Entwurf/);assert.match(html,/&lt;script&gt;/);assert.match(html,/Begrenzung/);
 assert.doesNotMatch(html,/Privater Text|<script>/);
 sheet.release=true;
 assert.match(reportPage(sheet,''),/Privater Text/);
 sheet.profile.languageWeight=0;
 assert.doesNotMatch(reportPage(sheet,''),/Privater Text|Sprachnote/);
});
test('exam print uses only the configured school image and escapes names on every report',()=>{
 const {reportPage,printDocument}=loadEsmGraph('src/ui/exam-report.js').exports;
 const sheet={studentName:'A & B',courseName:'Kurs',assessmentTitle:'Test',date:'2026-12-01',
   tasks:[{id:'a',title:'Teil <A>',max:4},{id:'b',title:'B',max:2}],points:{a:0,b:null},
   profile:{kind:'sek1',languageWeight:0,thresholds:[95,0]},result:{total:0,max:6,final:null}};
 const png='data:image/png;base64,iVBORw0KGgoAAAAA';
 const page=profile=>reportPage(sheet,'Entwurf',['1','6'],profile);
 const custom=page({name:'Schule <Nord>',logoMode:'custom',logoDataUrl:png});
 const batch=printDocument([custom,custom]);
 assert.equal(batch.split(png).length,3);
 assert.match(custom,/Schule &lt;Nord&gt;/);
 assert.match(custom,/01\.12\.2026/);
 assert.match(custom,/Teil &lt;A&gt;/);
 assert.match(custom,/Erfasste Summe/);
 assert.match(custom,/Offen/);
 assert.match(custom,/Unterschrift der Lehrkraft/);
 assert.match(page({logoMode:'auto'}),/src="Logo.png"/);
 assert.doesNotMatch(page({logoMode:'auto'}),/placeholder-logo/);
 assert.doesNotMatch(page({logoMode:'none',logoDataUrl:png}),/<img/);
 assert.doesNotMatch(page({logoMode:'custom',logoDataUrl:'https:\/\/example.org\/logo.png'}),/<img|example.org/);
});
test('workspace provides a mount point for the linked correction editor',()=>{
 assert.equal(typeof loadEsmGraph('src/ui/exam-workspace.js').exports.renderExamWorkspace,'function');
});
