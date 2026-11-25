import { fork, type ChildProcess } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

export async function worker(mode: string, directory: string, repository = ''): Promise<{ child: ChildProcess; message: Record<string, unknown> }> {
  const child = fork(fileURLToPath(new URL('./recovery-worker.js', import.meta.url)), [mode, directory, repository], { stdio: ['ignore', 'ignore', 'pipe', 'ipc'] });
  const timer = setTimeout(() => child.kill(), 15000);
  try {
    const message = await Promise.race([
      once(child, 'message').then(([value]) => value as Record<string, unknown>),
      once(child, 'exit').then(([code]) => { throw new Error(`Fixture worker exited early: ${String(code)}`); })
    ]);
    return { child, message };
  } finally { clearTimeout(timer); }
}
export async function stop(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null) return;
  const exit = once(child, 'exit'); child.kill('SIGKILL'); await exit;
}
