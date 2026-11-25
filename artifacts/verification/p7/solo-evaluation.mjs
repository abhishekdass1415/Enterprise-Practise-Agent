// Eligibility rules for fresh solo records. No record or prose grants execution permission.
export function evaluateSoloRecords(protocol, records) {
  protocol ??= {};
  const blockers = [], eligible = [], failures = [];
  if (protocol?.schema !== 'p7-solo-stats-protocol-v1' || protocol.cohort !== 'solo-development-measured' || protocol.taskId !== 'dl-sec-empty-stats-v1') blockers.push('Fresh approved solo protocol required');
  for (const record of records) {
    const { start, finish } = record;
    if (!start || !['manual', 'agent'].includes(start.condition) || start.origin !== 'operator-command' || start.taskId !== protocol.taskId || start.participant !== protocol.participantId || record.fixture === true || start.fixture === true || start.synthetic === true) {
      blockers.push('Old, synthetic or mismatched trial cannot qualify'); continue;
    }
    if (!finish) { blockers.push('Unfinished trial retained; explicit stop/inspection required'); continue; }
    const seconds = (Date.parse(finish.finishedAt) - Date.parse(start.startedAt)) / 1000;
    if (!Number.isFinite(seconds) || seconds <= 0 || finish.durationSeconds !== seconds || !Number.isFinite(finish.humanReworkSeconds)
      || finish.humanReworkSeconds < 0 || finish.humanReworkSeconds > seconds || finish.origin !== 'operator-command' || !finish.humanReviewNotes?.trim()) {
      blockers.push('Actual consistent timing, known rework and review required'); continue;
    }
    if (record.validationError !== false) { blockers.push('Source/protocol/check/environment or native proof mismatch'); continue; }
    if (!['verified', 'unverified', 'blocked', 'failed', 'cancelled'].includes(finish.outcome)) { blockers.push('Explicit outcome required'); continue; }
    if (finish.outcome !== 'verified') failures.push(start.id);
    if (record.interrupted || finish.interrupted || start.referenceExposure !== false || finish.unassistedAndUninterrupted !== true) {
      blockers.push('Interrupted or reference-assisted trial is ineligible'); continue;
    }
    if (finish.outcome === 'verified') eligible.push(record);
  }
  // The first eligible completion is primary, never the fastest cherry-picked run.
  const primary = condition => eligible.filter(r => r.start.condition === condition).sort((a, b) => Date.parse(a.start.startedAt) - Date.parse(b.start.startedAt))[0];
  const manual = primary('manual'), agent = primary('agent');
  const intervals = records.filter(r=>r.start&&r.finish&&Number.isFinite(Date.parse(r.start.startedAt))&&Number.isFinite(Date.parse(r.finish.finishedAt)))
    .sort((a,b)=>Date.parse(a.start.startedAt)-Date.parse(b.start.startedAt));
  for(let i=1;i<intervals.length;i++)if(Date.parse(intervals[i].start.startedAt)<Date.parse(intervals[i-1].finish.finishedAt))blockers.push('Overlapping solo trial intervals require inspection');
  if (!manual) blockers.push('Fresh verified measured manual baseline missing');
  if (!agent) blockers.push('Fresh verified measured agent trial/native proof missing');
  if (manual && agent && Date.parse(agent.start.startedAt) < Date.parse(manual.finish.finishedAt)) blockers.push('Approved manual-first condition order differs');
  return { status: blockers.length ? 'blocked' : 'solo-records-ready-for-independent-human-review', blockers: [...new Set(blockers)],
    cohort: protocol?.cohort, counts: { trials: records.length, eligible: eligible.length, failures: failures.length },
    primary: { manual: manual?.start.id ?? null, agent: agent?.start.id ?? null },
    comparison: manual && agent ? { manualWallSeconds: manual.finish.durationSeconds, agentWallSeconds: agent.finish.durationSeconds,
      manualReworkSeconds: manual.finish.humanReworkSeconds, agentReworkSeconds: agent.finish.humanReworkSeconds } : null,
    limitations: protocol?.limitations ?? [], readinessApproved: false };
}
