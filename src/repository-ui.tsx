import { useEffect, useState } from 'react';
import { Box, Text, useInput, render } from 'ink';
import { readFileSync } from 'node:fs';
import { RepositoryTask } from './repository-task.js';

function RepositoryConversation({ task, quit }: { task: RepositoryTask; quit: () => void }) {
  const [state, setState] = useState(task.snapshot());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => task.subscribe(() => setState(task.snapshot())), [task]);
  useInput((input, key) => {
    if (input === 'c' || (key.ctrl && input === 'c')) { task.cancel(); return; }
    if (input === 'r') { task.requestChanges(); return; }
    if (input === 'n' && state.phase === 'paused' && !busy) { try { task.reviewRevision(); } catch (error) { setError(error instanceof Error ? error.message : 'Fresh protected runner required'); } return; }
    if (input === 'q' && !busy) { if (state.phase === 'awaiting_approval') task.cancel(); quit(); return; }
    if (input === 'y' && state.phase === 'awaiting_approval' && !busy) {
      setBusy(true);
      void task.approve().catch(() => setError('Task stopped; inspect protected evidence before another action.')).finally(() => setBusy(false));
    }
  });
  return <Box flexDirection="column">
    <Text bold>P5 disposable Python repository qualification</Text>
    {task.qualification() === 'cancel-first-native-action' && <Text>Cancellation qualification: use r, then n to review revision 2, then y. This reviewed fixture cancels the first active native action; it is not expected to finish the coding task.</Text>}
    <Text>Repository: {state.root} | Branch: {state.branch}</Text>
    <Text>State: {state.phase} | Outcome: {state.outcome}</Text>
    <Text>Plan revision {state.revision}: fix add(a,b) in calc.py to return a + b.</Text>
    <Text>Scope: replace calc.py contents; explicit overlap with staged fixture baseline. Preserve notes.txt and untracked.txt exactly.</Text>
    <Text>Actions: read-only Git inspection, bounded read/edit, fixed Python addition checks, attributable diff. No delete/reset/stash/commit/push.</Text>
    <Text>Checks: four addition cases plus protected original-file hashes. Failed checks may lead to further in-scope repairs; repeated proposals pause.</Text>
    <Text>Limits: one disposable task; general repository execution and automatic interrupted-task resume remain disabled.</Text>
    {state.log.slice(-12).map((line, index) => <Text key={index}>{line}</Text>)}
    {state.report && <Text>Evidence: {state.report} | Human review required</Text>}
    <Text>{state.phase === 'awaiting_approval' ? 'y Approve / r Request changes / c Cancel / q Quit' : busy ? 'c Cancel / r Pause for changes; waiting for execution and cleanup' : state.phase === 'paused' ? 'n Review a new bounded revision / q Quit' : 'q Quit'}</Text>
    {error && <Text>{error}</Text>}
  </Box>;
}
export async function startRepositoryDemo(slot: 'original' | 'negative' | 'refresh' = 'original'): Promise<void> {
  if (!process.stdin.isTTY) throw new Error('Interactive human terminal required; no automatic approval');
  const receipt = JSON.parse(readFileSync(slot === 'original' ? '.genesis/local/p5-runner.json' : `.genesis/local/p5-${slot}-runner.json`, 'utf8'));
  const task = new RepositoryTask(receipt.bundle);
  try {
    const app = render(<RepositoryConversation task={task} quit={() => app.unmount()} />, { exitOnCtrlC: false });
    await app.waitUntilExit();
  } finally { task.close(); }
}
