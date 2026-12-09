import { normalizeSchoolProfile } from '../domain/state.js';

const escape=value=>String(value??'–').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const show=value=>escape(typeof value==='number'?value.toLocaleString('de-DE',{maximumFractionDigits:8}):value);
const criteria={norms:'Sprachliche Normen',expression:'Ausdruck und Aufbau',form:'Äußere Form'};

function heading(sheet,status,profile) {
  const school=normalizeSchoolProfile(profile);
  // Only a school image belongs on feedback. The app's generic fallback stays in the app.
  const logo=school.logoMode==='auto'?'Logo.png':school.logoDataUrl;
  const date=String(sheet.date||'–').replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$3.$2.$1');
  return `<header>
    <div>${school.name?'<p class="school">'+escape(school.name)+'</p>':''}<h1>Klausurgutachten</h1></div>
    ${logo?'<img alt="" src="'+escape(logo)+'">':''}
  </header>
  ${status?'<p class="status">'+escape(status)+'</p>':''}
  <dl class="meta">
    <div><dt>Name</dt><dd>${escape(sheet.studentName)}</dd></div>
    <div><dt>Kurs oder Klasse</dt><dd>${escape(sheet.courseName)}</dd></div>
    <div><dt>Leistung</dt><dd>${escape(sheet.assessmentTitle)}</dd></div>
    <div><dt>Datum</dt><dd>${escape(date)}</dd></div>
  </dl>`;
}

function share(value,max) {
  if (!Number.isFinite(value) || !(max>0)) return '–';
  const percent=value/max*100;
  const width=Math.min(100,Math.max(0,percent));
  const approximate=Math.abs(percent-Math.round(percent*10)/10)>1e-10;
  const label=(approximate?'≈ ':'')+percent.toLocaleString('de-DE',{maximumFractionDigits:1});
  return `<span class="share"><span class="track" aria-hidden="true"><i style="width:${width}%"></i></span>${label} %</span>`;
}

function taskTable(sheet) {
  const {tasks,points,result:r}=sheet;
  const complete=tasks.length>0 && tasks.every(t=>points[t.id]!=null);
  const rows=tasks.map(t=>`<tr><th scope="row">${escape(t.title)}</th>
    <td>${points[t.id]==null?'offen':show(points[t.id])}</td><td>${show(t.max)}</td>
    <td>${share(points[t.id],t.max)}</td></tr>`).join('');
  return `<h2>Aufgabenergebnisse</h2>
    <table class="tasks"><colgroup><col><col style="width:18%"><col style="width:16%"><col style="width:27%"></colgroup>
    <thead><tr><th>Aufgabe</th><th>Erreichte BE</th><th>Max. BE</th><th>Anteil</th></tr></thead>
    <tbody>${rows}</tbody><tfoot><tr><th scope="row">${complete?'Summe':'Erfasste Summe'}</th>
    <td>${show(r.total)}</td><td>${show(r.max)}</td><td>${complete?share(r.total,r.max):'–'}</td></tr></tfoot></table>`;
}

function calculation({profile:p,result:r}) {
  const w=p.languageWeight, lower=p.kind==='sek1';
  const grade=value=>value==null?'Offen':show(value)+(lower?'':' NP');
  let working='';
  if (r.raw!=null) {
    const formula=!lower && w ? `${show(r.subject)} × ${show(100-w)} % + ${show(r.language)} × ${show(w)} % = ` : '';
    const rounded=!lower && r.rounded!=null && r.raw!==r.rounded ? ' · gerundet '+show(r.rounded)+' NP' : '';
    working=`<p class="working">Rechenwert &nbsp; ${formula}${show(r.raw)}${rounded}</p>`;
  }
  return `<section class="calculation"><h2>Berechnung der Gesamtnote</h2>
    <div class="summary"><div class="parts">
      <p>Fachliche Leistung (${show(100-w)} %) <b>${grade(r.subject)}</b></p>
      ${w?`<p>Sprachnote (${show(w)} %) <b>${grade(r.language)}</b></p>`:''}
      ${working}${r.capped?'<p>Begrenzung auf 1 NP wegen 0 Fachnotenpunkten.</p>':''}
    </div><div class="grade">${lower && w?'Festgesetzte Note':'Gesamtnote'}<strong>${grade(r.final)}</strong></div></div></section>`;
}

function feedback(sheet) {
  const entries=sheet.profile.languageWeight && sheet.release
    ? Object.entries(sheet.matrix||{}).filter(([,v])=>v) : [];
  const language=entries.map(([key,v])=>`<p class="criterion"><b>${escape(criteria[key])} · ${escape(v.band)} NP</b><br>${escape(v.text)}</p>`).join('');
  return (language?'<section><h2>Sprachliche Darstellungsleistung</h2>'+language+'</section>':'')+
    (sheet.comment?'<section><h2>Individuelle Rückmeldung</h2><p class="feedback">'+escape(sheet.comment)+'</p></section>':'');
}

function scale(profile,labels) {
  const limits=profile.thresholds;
  const caption=profile.kind==='berlin'?'Berlin · Naturwissenschaften':'Eigenes Schema';
  const cells=values=>values.map(value=>'<td>'+escape(String(value).replace('.',','))+'</td>').join('');
  const count=limits.some(n=>String(n).length>3)?8:16;
  let rows='';
  for(let i=0;i<limits.length;i+=count) {
    const group=limits.slice(i,i+count);
    rows+=`<tr><th>${profile.kind==='sek1'?'Note':'NP'}</th>${cells(group.map((_,j)=>labels[i+j]??(15-i-j)))}</tr>
      <tr><th>ab %</th>${cells(group)}</tr>`;
  }
  return `<footer><h2>Notenschlüssel <span>${caption}</span></h2>
    <table class="scale"><tbody>${rows}</tbody></table>
    <p class="signature">Unterschrift der Lehrkraft</p></footer>`;
}

export function reportPage(sheet,status,labels=[],school) {
  return '<article><div class="identity"><div>'+heading(sheet,status,school)+'</div></div>'+
    '<div class="content">'+taskTable(sheet)+calculation(sheet)+feedback(sheet)+
    scale(sheet.profile,labels)+'</div></article>';
}

const styles=`
  @page { size:A4; margin:15mm 17mm 16mm }
  * { box-sizing:border-box }
  body { margin:0; color:#192d3d; font:10.5pt/1.36 "Segoe UI",Arial,sans-serif; font-variant-numeric:tabular-nums }
  article { overflow-wrap:anywhere; --accent:#1d6662; --rule:#c9d8da; --muted:#465e69 }
  article+article { break-before:page }
  h1,h2,p,dl,dd { margin:0 }
  h1 { font:normal 25pt/1.15 Georgia,serif }
  h2 { margin:3.5mm 0 1.3mm; font-size:11.5pt; break-after:avoid }
  header { display:flex; align-items:center; justify-content:space-between; gap:7mm;
    border-top:2.5pt solid var(--accent); padding-top:4mm; break-after:avoid }
  header div { min-width:0 }
  header img { max-width:42mm; max-height:16mm; object-fit:contain }
  .school { color:var(--accent); font-weight:700; letter-spacing:.04em; margin-bottom:1mm }
  .status { margin-top:2mm; font-weight:700; color:var(--accent); break-after:avoid }
  .meta { display:grid; grid-template-columns:3fr 2fr; gap:1.5mm 7mm; margin-top:3mm;
    padding:2mm 0; border-block:1px solid var(--rule) }
  dt { color:var(--muted); font-size:9pt }
  dd { font-weight:600; font-size:11pt }
  header,.meta,tr,.calculation,.criterion,footer { break-inside:avoid }
  table { width:100%; table-layout:fixed; border-collapse:collapse; font-size:10pt }
  th,td { padding:1mm 1.6mm; border-bottom:1px solid var(--rule); text-align:right }
  th:first-child { text-align:left; padding-left:0 }
  thead th { font-size:9pt; color:var(--muted) }
  tbody th { font-weight:500 }
  tfoot { display:table-row-group; font-weight:700 }
  tfoot th,tfoot td { border-top:1.2pt solid var(--accent) }
  .share { display:flex; align-items:center; justify-content:space-between; gap:1mm }
  .track { width:54%; height:1.7mm; background:#e2ebeb; print-color-adjust:exact }
  .track i { display:block; height:100%; background:var(--accent) }
  .summary { display:grid; grid-template-columns:minmax(0,1fr) 44mm; border:1px solid var(--rule) }
  .parts { padding:2.5mm 3mm }
  .parts p { display:flex; justify-content:space-between; gap:2mm }
  .parts p+p,.criterion+.criterion { margin-top:1.2mm }
  .parts .working { display:block; padding-top:1.6mm; border-top:1px solid var(--rule); color:var(--muted); font-size:9.5pt }
  .grade { display:grid; align-content:center; text-align:center; padding:2mm;
    border-left:1.4pt solid var(--accent); background:#edf5f3; color:var(--accent); font-weight:600; print-color-adjust:exact }
  .grade strong { font:normal 23pt/1.25 Georgia,serif }
  .feedback { white-space:pre-wrap; orphans:3; widows:3 }
  .criterion { font-size:10pt }
  .content > section:last-of-type { break-after:avoid }
  footer h2 { font-size:9pt; color:var(--muted) }
  footer h2 span { margin-left:2mm; font-weight:400 }
  .scale { font-size:8.5pt }
  .scale th { width:12mm }
  .scale td,.scale th { padding:0.8mm 0; text-align:center }
  .scale tr:nth-child(odd) td { font-weight:700; border-top:1px solid var(--rule) }
  .signature { margin-top:10mm; width:60mm; border-top:1px solid var(--muted); padding-top:1mm; color:var(--muted); font-size:9pt }
  @media print {
    /* Repeat the student's identity when long feedback spans several pages. */
    article { display:table; width:100%; table-layout:fixed }
    .identity { display:table-header-group; break-inside:avoid }
    .identity > div,.content { display:table-cell }
    .identity > div { padding-bottom:2mm }
    .content > h2:first-child { margin-top:1.5mm }
  }
  @media screen {
    body { background:#e9eeee }
    article { max-width:210mm; margin:1rem auto; padding:clamp(12px,5vw,17mm); background:white }
  }
  @media screen and (max-width:560px) {
    header img { max-width:24vw }
    h1 { font-size:18pt }
    .summary { grid-template-columns:1fr }
    .grade { border:0; border-top:1px solid var(--rule) }
    .track { display:none }
    .share { justify-content:flex-end }
    .scale { font-size:7pt }
  }
`;

export function printDocument(pages) {
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Klausurgutachten</title><style>${styles}</style></head><body>${pages.join('')}</body></html>`;
}
