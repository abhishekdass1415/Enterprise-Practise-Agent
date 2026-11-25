# P6 Microsoft prerequisite install — failure and recovery proposal

## Summary

The owner ran the reviewed administrator command. It exited **1**, with the first causal error `0x80131500: Please update Visual Studio Installer before proceeding.` The approved `--noUpdateInstaller` restriction prevented an implicit installer replacement. C++ and the SDK remain unavailable; Rust installation has not started. P6 remains incomplete.

## Evidence and reconciliation

Original owner output: `C:\Users\acer\.codex\attachments\c2f56e11-3211-4dad-a59e-2187da684042\Pasted text.txt`.

Preserved records: `.genesis/local/p6/cxx-install-intent.json` and `cxx-install-result.json`; exit 1, restartRequired false. The installer binary remains version 4.8.60.55523 with its original SHA256 `ffcec84bda5c630d7cc29d233ebc6ea669c2b5a437130dee8973feed51d184b9`.

The log shows successful component selection, then the installer-upgrade prerequisite failure. Subsequent `RequestCanceled`/channel-download errors followed shutdown; they do not establish that DNS or connectivity caused the initial failure. Some installer metadata/feed/cache operations occurred, so this is not a claim that the attempt changed nothing.

Read-only reconciliation found no surviving `setup.exe`/`vs_installer.exe`, no C++ tools instance from `vswhere`, no MSVC default-version file and no SDK 26100 library directory. No blind retry or automatic cleanup was performed. The original intent/result stay intact.

## Concrete scope amendment proposed

Use Microsoft's documented **installer-only** bootstrapper mode to update the management installer, without updating the Visual Studio product. The new script `update-installer-only.ps1` is preview-only by default. Its proposed `-Run` operation:

1. Requires the same owner in administrator PowerShell and the reconciled failed-attempt/original installer identity.
2. Records intent and current product version baseline before downloading anything; refuses an existing update attempt rather than replaying it.
3. Downloads the Community bootstrapper from Microsoft's documented `https://aka.ms/vs/stable/vs_community.exe` source into a new project-local folder. Records its actual hash/version and requires a Valid Microsoft Corporation Authenticode signature before execution.
4. Runs only `--installerOnly --quiet --wait --norestart`; no C++ modification or Visual Studio product-update verb is chained.
5. Records the exit/restart status and new installer signature/version/hash, and verifies registered product identities/paths/versions stayed unchanged. No automatic reboot or original-attempt deletion occurs.

The original setup approval explicitly excluded installer updates. This amendment therefore needs the owner's approval before its download or execution. A successful installer-only update will still require independent inspection and a newly pinned, history-preserving C++ retry plan; the original `install-cxx.ps1` must not be rerun as-is after its recorded attempt.

Sources: [Microsoft installer-only parameter](https://learn.microsoft.com/en-us/visualstudio/install/use-command-line-parameters-to-install-visual-studio?view=visualstudio), [official bootstrapper links in Microsoft documentation](https://raw.githubusercontent.com/MicrosoftDocs/visualstudio-docs/main/docs/install/use-command-line-parameters-to-install-visual-studio.md). The installer mode is distinct from a product `update`; the script will not use the latter.
