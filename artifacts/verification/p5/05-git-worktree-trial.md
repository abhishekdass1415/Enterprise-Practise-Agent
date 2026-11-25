# P5 first native trial: Git worktree discovery

The owner approved the coding plan and the native AgentUser runner executed exactly one read-only `diff` action in bundle `8c874371e3e54421973b4d0bc37d3abc`. All five protected-access denials passed, JobHost reported a drained tree/exit 0, and Git root/branch commands returned the correct workspace/master. Git status and diff returned exit 128: `fatal: this operation must be run in a work tree`. The application paused unverified. No model call or edit ran.

Read-only inspection confirmed all original file/Git metadata hashes unchanged, zero owners/active activities, one matching archived stopped-worker activity and actual absence of the consumed scheduled task. Its original bundle, task database, action/model/approval/evidence records remain intact. Only its local pointer/preparation-intent records were archived under `.genesis/local/p5-trial-8c874371e3e54421973b4d0bc37d3abc` after that reconciliation.

The native Git wrapper now explicitly supplies the approved `--git-dir`, `--work-tree` and `-C` paths instead of relying on containerized worktree discovery. This adds no write/network permission or general command access. The explicit-root author check passed; native validation remains pending, so this is not yet a claimed native fix.

## Fresh reviewed target

Fresh bundle: `C:\ProgramData\EnterpriseAgentP5-ba1b1ee228a445febc3e8af81bec7bd3`.

Manifest SHA256: `0912b0f8541d2387f30086ea577f30a0116ff7b82937e8a91e003a5e2d4bb1e9`. The same approved Python3.12 copy has 2,363 independently verified files; five author checks passed. No setup approval or worker start exists yet. The task remains bounded to calc.py and the same protected-access, readonly employee-file and deny-network settings.

If the old paused view is still open, press q to close it. Keep AgentUser signed in. From the **normal owner account's administrator PowerShell**, run once:

```powershell
& "C:\ProgramData\EnterpriseAgentP5-ba1b1ee228a445febc3e8af81bec7bd3\authority\provision-task.ps1" -ProvisionOnly -ApprovePlan
```

This approves/provisions the new fixed task without starting it. Return its JSON output; a subsequent non-elevated application plan review must approve execution. Do not reuse the consumed first-trial task or reopen its executed records with the unstarted-only recovery helper.
