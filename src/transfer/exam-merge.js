// The caller works on an isolated import candidate. Any conflict cancels the entire import.
export function mergeCorrection(target,source,studentIds,same,protectedArchive=false) {
  const fail=()=>{throw new Error('Korrekturkonflikt. Aufgaben, Personen, Rückmeldungen oder Zielnoten weichen ab. Bitte die Sicherungen vor dem Zusammenführen prüfen.');};
  if(!source.correction && !target.correction) return;
  const incoming=source.correction;
  if(incoming){
    const {rows,...definition}=incoming;
    if(!target.correction){
      if(protectedArchive) fail();
      target.correction={...definition,rows:[]};
    }
    const {rows:current,...existing}=target.correction;
    if(!same(existing,definition)) fail();
    const seen=new Set();
    for(const row of rows){
      const studentId=studentIds.get(row.studentId);
      if(!studentId || seen.has(studentId)) fail();
      seen.add(studentId);
      const mapped={...row,studentId};
      const found=current.find(item=>item.studentId===studentId);
      if(found ? !same(found,mapped) : protectedArchive) fail();
      if(!found) current.push(mapped);
    }
  }
  for(const [oldId,score] of Object.entries(source.scores || {})){
    const id=studentIds.get(oldId);
    if(!target.correction.rows.some(row=>row.studentId===id)) continue;
    if(target.scores?.[id] && !same(target.scores[id],score)) fail();
    if(protectedArchive && !target.scores?.[id]) fail();
  }
}
