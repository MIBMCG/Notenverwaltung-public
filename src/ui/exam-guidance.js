const storageKey='notenverwaltung.examGuidance';
const modes={on:'Hinweise mit Puls',text:'Nur Hinweise',off:'Hilfe aus'};

// Only the preference is persistent. The step belongs to this editor session.
export function createExamGuidance(root,view){
  const doc=root.ownerDocument;
  const control=doc.createElement('select');
  control.setAttribute('aria-label','Bedienhilfe');
  control.className='exam-guide';
  for(const [value,label] of Object.entries(modes)){
    const option=doc.createElement('option');
    option.value=value;
    option.textContent=label;
    control.appendChild(option);
  }
  let mode='on';
  try{
    const saved=localStorage.getItem(storageKey);
    if(Object.hasOwn(modes,saved)) mode=saved;
  }catch{ /* Local storage may be unavailable for an offline file. */ }
  control.value=mode;
  const hint=doc.createElement('div');
  hint.className='exam-hint';
  hint.setAttribute('role','status');
  let active=null,step={},error=false;
  function stop(){
    if(!active) return;
    active.classList.remove('exam-pulse');
    active.removeEventListener('animationend',stop);
    active.removeEventListener('animationcancel',stop);
    active=null;
  }
  function show(){
    const text=mode==='off' || error?'':step.text || '';
    if(hint.textContent!==text) hint.textContent=text;
    hint.classList.toggle('exam-ready',!error && step.target?.tagName==='BUTTON');
  }
  control.addEventListener('change',()=>{
    mode=control.value;
    stop();
    show();
    try{localStorage.setItem(storageKey,mode);}catch{ /* Keep the choice for this view. */ }
  });
  function update(next,animate=true){
    const changed=view.guidanceStep!==undefined && view.guidanceStep!==next.key;
    view.guidanceStep=next.key;
    step=next;
    show();
    if(active!==step.target || changed) stop();
    if(!changed || !animate || !step.target || step.target.disabled || mode!=='on' || error ||
      doc.body.getAttribute('data-motion')==='off' ||
      globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    active=step.target;
    active.classList.add('exam-pulse');
    active.addEventListener('animationend',stop);
    active.addEventListener('animationcancel',stop);
  }
  function setError(blocked){
    if(error===blocked) return;
    error=blocked;
    if(error) stop();
    show();
  }
  function reset(){
    update({});
  }
  return {control,hint,update,setError,reset};
}
