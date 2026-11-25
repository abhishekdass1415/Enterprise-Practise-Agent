#!/usr/bin/env node
// No runtime download, environment mutation or native provisioning from the package entrypoint.
if (process.platform !== 'win32' || process.arch !== 'x64' || process.version !== 'v22.23.3') {
  console.error('This development package requires Windows x64 and separately installed Node 22.23.3. No runtime download or substitution.');
  process.exitCode = 1;
} else if (process.argv.slice(2).some(arg => arg.startsWith('--repository-'))) {
  console.error('Protected repository demos are development-only and require separately reviewed source-bound setup.');
  process.exitCode = 1;
} else {
  await import(new URL('../../dist/cli.js', import.meta.url));
}
