import {evaluateSoloRecords} from './solo-evaluation.mjs';
export function evaluateRepeatRecords(protocol,records,history){
 const problems=[];
 if(protocol?.evaluationKind!=='exposed-repeat'||protocol?.taskExposure!=='prior-interrupted-manual-attempt'||protocol?.approvalDecision!=='DECISION-89a8be24')problems.push('Approved exposed-repeat protocol required');
 if(history?.validated!==true||history?.sha256!==protocol?.priorEvidence?.sha256||history?.trial!=='ac9f346a8a774d7bb37dc3c5f10e6c7c')problems.push('Retained historical failure proof missing or changed');
 const candidates=[],excluded=[];
 for(const r of records){
  if(r.start?.taskExposure!==protocol.taskExposure){problems.push('Prior task exposure disclosure missing');candidates.push(r);continue;}
  if(r.finish&&['unverified','blocked','failed','cancelled'].includes(r.finish.outcome)&&r.closureValidated===true&&r.start.origin==='operator-command'&&['manual','agent'].includes(r.start.condition)&&r.start.participant===protocol.participantId&&r.start.taskId===protocol.taskId&&r.start.synthetic!==true&&r.start.fixture!==true&&r.fixture!==true&&r.finish.origin==='operator-command'&&r.finish.humanReviewNotes?.trim()&&Number.isFinite(r.finish.durationSeconds)&&r.finish.durationSeconds>0&&r.finish.durationSeconds===(Date.parse(r.finish.finishedAt)-Date.parse(r.start.startedAt))/1000){excluded.push({id:r.start.id,outcome:r.finish.outcome,interrupted:r.finish.interrupted,rework:r.finish.humanReworkSeconds,reason:r.finish.humanReviewNotes});continue;}
  candidates.push(r);
 }
 const result=evaluateSoloRecords(protocol,candidates);
 // All attempts, including excluded failures, retain their raw intervals.
 const intervals=records.filter(r=>r.start&&r.finish).sort((a,b)=>Date.parse(a.start.startedAt)-Date.parse(b.start.startedAt));
 for(let i=1;i<intervals.length;i++)if(Date.parse(intervals[i].start.startedAt)<Date.parse(intervals[i-1].finish.finishedAt))problems.push('Overlapping attempt intervals require inspection');
 result.blockers=[...new Set([...problems,...result.blockers])];result.status=result.blockers.length?'blocked':'solo-records-ready-for-independent-human-review';
 result.evaluationKind='exposed-repeat';result.history=history;result.excludedAttempts=excluded;result.counts={...result.counts,trials:records.length,failures:records.filter(r=>r.finish&&r.finish.outcome!=='verified').length,historicalBlocked:history?.validated?1:0};
 if(result.comparison)result.comparison.interpretation='Descriptive exposed-repeat observations; no causal speedup or enterprise productivity claim';
 return result;
}
