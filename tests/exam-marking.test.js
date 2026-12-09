const test = require('node:test');
const assert = require('node:assert/strict');
const { loadEsmGraph } = require('./harness/load-esm-graph');
const m = loadEsmGraph('src/domain/exam-marking.js').exports;
const berlin = m.suggestProfile({schemaMode:'uppersec',subject:'Biologie'},'Q1');
const limits = [95,90,85,80,75,70,65,60,55,50,45,40,33,27,20,0];
const sheet = (profile,max=100) => ({profile,tasks:[{id:'a',title:'A',max}]});
const mark = (value,language,profile=berlin,max=100) =>
  m.evaluate(sheet(profile,max),{points:{a:value},language},{});
test('Berlin – alle Grenzwerte, Kombinationen, Farben und Deckel',()=>{
  assert.equal(berlin.kind,'berlin');
  let count=0;
  for(let f=0;f<=15;f++){
    const v=limits[15-f];
    for(let s=0;s<=15;s++){
      assert.equal(mark(v,s).final,Math.min(f===0?1:15,Math.floor((9*f+s+5)/10)));
      count++;
    }
    for(const delta of [-1,0,1]){
      if(v+delta<0) continue;
      const n=delta<0?f-1:f;
      assert.equal(mark(v+delta,0).subject,n);
      assert.equal(m.taskBand(v+delta,100,berlin).band,
        n>=13?'green':n>=10?'lightgreen':n>=7?'yellow':n>=5?'orange':'red');
    }
  }
  assert.equal(count,256);
  const r=mark(0,15);
  assert.deepEqual([r.raw,r.rounded,r.capped,r.final],[1.5,2,true,1]);
  assert.equal(mark(94999,0,berlin,100000).subject,14);
  assert.equal(m.evaluate({profile:berlin,tasks:[{id:'a',max:1},{id:'b',max:9}]},
    {points:{a:1,b:0},language:0},{}).subject,0);
});
test('Eigene Grenzen, halbe BE, offene Werte und Rundungsarten',()=>{
  const p={...berlin,kind:'custom',step:0.5,languageWeight:0,thresholds:[95.1,...limits.slice(1)]};
  assert.equal(mark(475.5,99,p,500).final,15);
  assert.equal(mark(475,0,p,500).final,14);
  for(const x of [null,undefined,NaN,Infinity,-1,100.5,0.2,'1']) assert.equal(mark(x,0).final,null);
  assert.equal(mark(95,0.5).final,null);
  assert.equal(mark(95,null).subject,15);
  for(const bad of [{thresholds:limits.slice(1)},{thresholds:[90,...limits.slice(1)]},{languageWeight:100},{step:0.2}])
    assert.ok(m.validateProfile({...p,...bad}).length);
  assert.ok(m.validateProfile({...berlin,cap:false}).length);
  for(const [rounding,expected] of [['up',2],['down',1],['nearest',2]])
    assert.equal(mark(0,15,{...p,languageWeight:10,cap:false,rounding}).final,expected);
});
test('Sek I bindet freie Festsetzung an Zuordnung und Eingaben',()=>{
  const p={...m.suggestProfile({schemaMode:'grades'}),reviewed:true,languageWeight:10};
  const s=sheet(p), row={points:{a:100},language:'1'};
  const settings={gradeMapping:{'1+':1,'1':1,'3':3}};
  assert.equal(m.evaluate(s,row,settings).final,null);
  const confirmed=m.confirmGrade(s,row,settings,'3');
  assert.equal(m.evaluate(s,confirmed,settings).final,'3');
  settings.gradeMapping['1']=2;
  assert.equal(m.evaluate(s,confirmed,settings).final,null);
  delete settings.gradeMapping['1'];
  assert.equal(m.evaluate(s,confirmed,settings).raw,null);
  assert.equal(m.evaluate(sheet({...p,languageWeight:0}),row,settings).final,'1+');
});

test('Fach und Phase bestimmen den Vorschlag, Sek-I-Farben folgen den Hauptnoten',()=>{
  for(const subject of ['Biologie','Chemie','Physik']){
    assert.equal(m.suggestProfile({schemaMode:'uppersec',subject},'Q3').kind,'berlin');
    assert.equal(m.suggestProfile({schemaMode:'uppersec',subject},null).kind,'custom');
  }
  assert.equal(m.suggestProfile({schemaMode:'uppersec',subject:'Deutsch'},'Q1').reviewed,false);
  const p=m.suggestProfile({schemaMode:'grades',subject:'Physik'},'Q3');
  assert.equal(p.kind,'sek1');
  assert.equal(m.taskBand(null,100,p).band,'neutral');
  m.labelsFor(p).forEach((label,i)=>{
    const expected=['green','lightgreen','yellow','orange','red','red'][Number(label[0])-1];
    assert.equal(m.taskBand(p.thresholds[i],100,p).band,expected);
  });
  assert.equal(m.taskBand(94999,100000,{...berlin,kind:'custom',thresholds:[99,97,95,...limits.slice(3)]}).band,'lightgreen');
});
