const escape=value=>String(value??'–').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const show=value=>escape(typeof value==='number'?value.toLocaleString('de-DE',{maximumFractionDigits:8}):value);
const criteria={norms:'Sprachliche Normen',expression:'Ausdruck und Aufbau',form:'Äußere Form'};

export function reportPage(sheet,status,labels=[]){
  const {profile:p,result:r}=sheet;
  const w=p.languageWeight;
  const rows=sheet.tasks.map(t=>'<tr><td>'+escape(t.title)+'</td><td>'+show(sheet.points[t.id])+'</td><td>'+show(t.max)+'</td></tr>').join('');
  const feedback=w && sheet.release ? Object.entries(sheet.matrix||{}).filter(([,v])=>v).map(([key,v])=>
    '<p><b>'+escape(criteria[key])+' · '+escape(v.band)+' NP</b><br>'+escape(v.text)+'</p>').join(''):'';
  const rounded=r.rounded!=null && p.kind!=='sek1' ? ' · gerundet '+show(r.rounded):'';
  return '<article><small>'+escape(sheet.courseName)+' · '+escape(sheet.date)+'</small><h1>'+escape(sheet.assessmentTitle)+'</h1>'+
    '<h2>'+escape(sheet.studentName)+'</h2><strong>'+escape(status)+'</strong>'+
    '<table><thead><tr><th>Aufgabe</th><th>Erreichte BE</th><th>Mögliche BE</th></tr></thead><tbody>'+rows+
    '</tbody><tfoot><tr><th>Summe</th><th>'+show(r.total)+'</th><th>'+show(r.max)+'</th></tr></tfoot></table>'+
    '<p>Fachliche Leistung ('+(100-w)+' %) <b>'+show(r.subject)+'</b>'+
    (w?' · Sprachnote ('+w+' %) <b>'+show(r.language)+'</b>':'')+'</p>'+
    (r.raw!=null?'<p>Rechenwert '+show(r.raw)+rounded+'</p>':'')+
    (r.capped?'<p>Begrenzung auf 1 NP wegen 0 Fachnotenpunkten.</p>':'')+
    '<h2>'+(p.kind==='sek1' && w?'Festgesetzte Note':'Gesamtergebnis')+' · '+show(r.final)+'</h2>'+feedback+
    (sheet.comment?'<h3>Individuelle Rückmeldung</h3><p class="feedback">'+escape(sheet.comment)+'</p>':'')+
    '<footer>'+(p.kind==='berlin'?'Berlin · Naturwissenschaften':'Eigenes Schema')+' · Mindestanteile<br>'+
    p.thresholds.map((v,i)=>show(labels[i]??(15-i))+' ab '+show(v)+' %').join(' · ')+'</footer></article>';
}

export function printDocument(pages){
  return '<!doctype html><html lang="de"><meta charset="utf-8"><title>Klausurgutachten</title><style>'+
    '@page{size:A4;margin:18mm}body{font:11pt/1.45 system-ui;color:#17283b;margin:0}article{overflow-wrap:anywhere}article+article{break-before:page}'+
    'h1,h2,h3{break-after:avoid;margin:.6em 0}h1{font-size:19pt}h2{font-size:14pt}table{width:100%;border-collapse:collapse;margin:1em 0}'+
    'th,td{text-align:right;border-bottom:1px solid #8797a2;padding:6px}th:first-child,td:first-child{text-align:left}tr{break-inside:avoid}tfoot{display:table-row-group}'+
    '.feedback{white-space:pre-wrap}footer{margin-top:2em;border-top:1px solid #8797a2;padding-top:1em;font-size:9pt}</style><body>'+pages.join('')+'</body></html>';
}
