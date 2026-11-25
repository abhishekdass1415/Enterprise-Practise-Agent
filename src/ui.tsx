import { useEffect, useState } from 'react';
import { Box, Text, useInput } from 'ink';
import type { Snapshot } from './contracts.js';
import type { FixtureTask } from './task.js';
import { Sanitizer } from './evidence.js';
import type { PilotTask } from './pilot-task.js';

const displaySanitizer = new Sanitizer([]);
export function TaskView({ state, draft = '', error = '', resumeAvailable = false, recoveryIssues = [] }: { state: Snapshot; draft?: string; error?: string; resumeAvailable?: boolean; recoveryIssues?: string[] }) {
  const safe = displaySanitizer.json(state);
  return <Box flexDirection="column">
    <Text bold>FIXTURE DEMO — no model, repository edits or shell execution</Text>
    <Text>Repository: {safe.repository} | Branch: {safe.branch}</Text>
    <Text>Session: {safe.sessionId} | State: {safe.phase} | Outcome: {safe.outcome ?? 'pending'}</Text>
    {safe.plan && <>
      <Text bold>Plan revision {safe.plan.revision}: {safe.plan.outcome}</Text>
      <Text>Scope: {safe.plan.scope.join('; ')}</Text>
      <Text>Actions: {safe.plan.actions.join('; ')}</Text>
      <Text>Checks: {safe.plan.checks.join('; ')}</Text>
      <Text>Uncertainties: {safe.plan.uncertainties.join('; ')}</Text>
    </>}
    {safe.progress.map((line, index) => <Text key={index}>{line}</Text>)}
    {safe.question && <Text>{safe.question}</Text>}
    {recoveryIssues.map((issue, index) => <Text key={'recovery-' + index}>{displaySanitizer.clean(issue)}</Text>)}
    {safe.report && <Text>Evidence: {safe.report} | Diff: no repository changes | Human review required</Text>}
    <Text>{safe.phase === 'ready' ? 'Enter synthetic task' : 'Commands: ' + (resumeAvailable && safe.phase === 'paused' ? 'resume | ' : '') + 'approve | changes YOUR REQUEST | cancel | quit'} &gt; {displaySanitizer.clean(draft)}</Text>
    {error && <Text>{displaySanitizer.clean(error)}</Text>}
  </Box>;
}

export function PublicTaskConversation({task,start,quit}:{task:PilotTask;start:()=>Promise<void>;quit:()=>void}) {
  const [state,setState]=useState(task.snapshot()),[draft,setDraft]=useState(''),[error,setError]=useState('');
  const [review]=useState(()=>task.review());
  useEffect(()=>task.subscribe(()=>setState(task.snapshot())),[task]);
  useInput((input,key)=>{
    if(key.escape||(key.ctrl&&input==='c')){task.cancel();return;}
    if(key.backspace||key.delete){setDraft(text=>text.slice(0,-1));return;}
    if(!key.return){if(!key.ctrl&&!key.meta)setDraft(text=>(text+input).slice(0,4000));return;}
    const command=draft.trim();setDraft('');setError('');
    try{
      if(command==='quit'){task.cancel();quit();}
      else if(command==='cancel')task.cancel();
      else if(command.startsWith('changes '))task.requestChanges(command.slice(8));
      else if(command==='approve')void start().catch(()=>setError('Task blocked; inspect evidence/setup. No replay or fallback.'));
      else setError('Use approve, changes YOUR REQUEST, cancel, or quit.');
    }catch{setError('Direction rejected; inspect current state.');}
  });
  return <Box flexDirection="column"><Text bold>PUBLIC REPOSITORY DEVELOPMENT TASK — explicit protected plan required</Text><Text>{review}</Text>
    <Text>Repository: {displaySanitizer.clean(state.root)} | Branch: {displaySanitizer.clean(state.branch)}</Text>
    <Text>State: {state.phase} | Outcome: {state.outcome}</Text>{state.log.map((line,i)=><Text key={i}>{displaySanitizer.clean(line)}</Text>)}
    {state.report&&<Text>Evidence: {displaySanitizer.clean(state.report)} | Human review required</Text>}
    <Text>approve | changes YOUR REQUEST | cancel | quit &gt; {displaySanitizer.clean(draft)}</Text>{error&&<Text>{error}</Text>}
  </Box>;
}

export function Conversation({ task, quit, resume, recoveryIssues = [] }: { task: FixtureTask; quit: () => void; resume?: () => void; recoveryIssues?: string[] }) {
  const [state, setState] = useState(task.snapshot());
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  useEffect(() => task.subscribe(() => setState(task.snapshot())), [task]);
  useInput((input, key) => {
    if (key.escape || (key.ctrl && input === 'c')) { task.cancel(); return; }
    if (key.backspace || key.delete) { setDraft(text => text.slice(0, -1)); return; }
    if (!key.return) { if (!key.ctrl && !key.meta) setDraft(text => (text + input).slice(0, 4000)); return; }
    const command = draft.trim(); setDraft(''); setError('');
    try {
      if (command === 'quit') { task.cancel(); quit(); return; }
      if (command === 'resume' && resume) resume();
      else if (command === 'cancel') task.humanDirection({ kind: 'cancel' });
      else if (state.phase === 'ready') task.submit(command);
      else if (command.startsWith('changes ')) task.humanDirection({ kind: 'changes', text: command.slice(8) });
      else if (command === 'approve') {
        task.humanDirection({ kind: 'approve', revision: state.plan?.revision });
        // Explicit demo composition. There is no production model or executable runner behind this seam.
        void task.step({ kind: 'fixture-check', hypothesis: 'Demonstrate approved fixture flow', nextStep: 'Observe fixture result' },
          async () => ({ passed: true, evidence: 'Synthetic check passed; no real tests executed', nextStep: 'Human review' }))
          .catch(() => setError('Fixture stopped; inspect persisted evidence.'));
      } else setError('Use approve, changes YOUR REQUEST, cancel, or quit.');
    } catch { setError('Direction rejected. Check current plan revision and state.'); }
  });
  return <TaskView state={state} draft={task.cleanDisplay(draft)} error={error} resumeAvailable={!!resume} recoveryIssues={recoveryIssues} />;
}
