import { evaluate } from '../domain/exam-marking.js';
import { compareRow } from '../domain/exam-sheet.js';
import { isAssessmentNotScheduledForStudent } from '../domain/exam-transfer.js';
import { SCORE_STATUS } from '../domain/state.js';

export function examProgress({course,assessment,settings,people,sheet,invalidIds}){
  const progress={total:0,complete:0,accepted:0,openIds:[]};
  if(course.archivedAt) return progress;
  const enrollments=new Map((course.enrollments||[]).filter(Boolean).map(e=>[e.studentId,e]));
  const rows=new Map((sheet?.rows||[]).map(r=>[r.studentId,r]));
  const current={...assessment,correction:sheet};
  const invalid=new Set(invalidIds);
  for(const {id} of people){
    const enrollment=enrollments.get(id);
    const cell=assessment.scores?.[id];
    if(!enrollment || enrollment.withdrawn || (cell && cell.status!==SCORE_STATUS.VALID)) continue;
    // The Q4 rule only needs this person's enrollment. Avoid scanning the roster for each person.
    if(isAssessmentNotScheduledForStudent({...course,enrollments:[enrollment]},assessment,id,settings)) continue;
    progress.total++;
    const row=rows.get(id);
    if(!row || invalid.has(id) || evaluate(sheet,row,settings).final==null){
      progress.openIds.push(id);
      continue;
    }
    if(!sheet.profile.reviewed) continue;
    progress.complete++;
    const diff=compareRow({assessment:current,settings},row);
    if(diff.accepted && !diff.gradeChanged && !diff.cellChanged) progress.accepted++;
  }
  return progress;
}

export function nextOpen(people,openIds,currentId){
  const open=new Set(openIds);
  const current=people.findIndex(p=>p.id===currentId);
  for(let offset=1;offset<=people.length;offset++){
    const {id}=people[(current+offset)%people.length];
    if(id!==currentId && open.has(id)) return id;
  }
  return null;
}
