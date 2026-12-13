// Each edit supplies a fresh immutable draft. A save may finish after a later edit.
export function createExamEditor({initial,save,focus,notify}) {
  let confirmed=initial, draft=initial, invalid='', pending=null, timer=null, disposed=false;
  let failed=false;
  const isClean=()=>!invalid && draft===confirmed && !pending;
  const canDiscard=()=>!disposed && !pending && failed && draft!==confirmed;
  async function drain(){
    while(!disposed && draft!==confirmed){
      const submitted=draft;
      failed=false;
      notify('Wird gespeichert …');
      try { await save(confirmed,submitted); }
      catch(error){
        clearTimeout(timer);
        failed=true;
        if(!disposed) notify(error?.message || 'Speichern fehlgeschlagen.',true,true);
        return false;
      }
      confirmed=submitted;
    }
    if(!disposed) notify(invalid || 'Gespeichert',!!invalid);
    return !disposed && !invalid;
  }
  function finish(){
    clearTimeout(timer);
    if(!pending) pending=drain().finally(()=>{pending=null;});
    return pending;
  }
  return {finish,focus,isClean,canDiscard,
    block(error){
      invalid=error;
      notify(error,true);
    },
    update(next,error=''){
      if(!error) draft=next;
      invalid=error;
      clearTimeout(timer);
      notify(error || 'Wird gespeichert …',!!error);
      if(!error) timer=setTimeout(finish,250);
    },
    dispose(){ disposed=true; clearTimeout(timer); }
  };
}
