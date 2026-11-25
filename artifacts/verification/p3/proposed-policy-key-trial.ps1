param([switch]$Apply, [ValidateSet('basic','descendant','launcher-crash','registry-and-state')][string]$Scenario = 'basic')
$ErrorActionPreference = 'Stop'
# Default is preview. -Apply is a separate, explicitly reviewed host-permission action.
$repositoryRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..\..'))
$localRoot = Join-Path $repositoryRoot 'tools\execution-helper\mxc-v1.0.1\policy-key-trials'
New-Item -ItemType Directory -Path $localRoot -Force | Out-Null
$trialId = [guid]::NewGuid().ToString('N')
$recordPath = Join-Path $localRoot ($trialId + '.json')
$capabilityName = 'enterpriseAgentFixture.policyRead.' + $trialId
$subKey = 'SOFTWARE\Microsoft\PowerShell\1\ShellIds\Microsoft.PowerShell'
foreach ($scope in @('MachinePolicy', 'UserPolicy')) {
    if ((Get-ExecutionPolicy -Scope $scope) -ne 'Undefined') { throw 'Managed execution policy is present; platform review required before this experiment.' }
}
Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
using System.Security.Principal;
public static class EpaFixtureCapability {
    [DllImport("KernelBase.dll", CharSet=CharSet.Unicode, SetLastError=true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool DeriveCapabilitySidsFromName(string name, out IntPtr groups, out uint groupCount, out IntPtr caps, out uint capCount);
    [DllImport("Kernel32.dll")] private static extern IntPtr LocalFree(IntPtr memory);
    private static void FreeArray(IntPtr array, uint count) {
        if (array == IntPtr.Zero) return;
        for (int i=0; i<count; i++) LocalFree(Marshal.ReadIntPtr(array, i*IntPtr.Size));
        LocalFree(array);
    }
    public static string Derive(string name) {
        IntPtr groups=IntPtr.Zero, caps=IntPtr.Zero; uint groupCount=0, capCount=0;
        try {
            if (!DeriveCapabilitySidsFromName(name, out groups, out groupCount, out caps, out capCount)) throw new Win32Exception(Marshal.GetLastWin32Error());
            if (capCount != 1) throw new InvalidOperationException("Expected one capability SID");
            return new SecurityIdentifier(Marshal.ReadIntPtr(caps)).Value;
        } finally { FreeArray(groups,groupCount); FreeArray(caps,capCount); }
    }
}
'@
$capabilitySid = New-Object System.Security.Principal.SecurityIdentifier ([EpaFixtureCapability]::Derive($capabilityName))
$key = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey($subKey, $false)
if ($null -eq $key) { throw 'Expected policy key is absent; do not create or infer one.' }
$sections = [System.Security.AccessControl.AccessControlSections]::Access
$originalAcl = $key.GetAccessControl($sections)
$originalSddl = $originalAcl.GetSecurityDescriptorSddlForm($sections)
$policyBefore = $key.GetValue('ExecutionPolicy')
$kindBefore = $key.GetValueKind('ExecutionPolicy').ToString()
$key.Close()
$desiredAcl = New-Object System.Security.AccessControl.RegistrySecurity
$desiredAcl.SetSecurityDescriptorSddlForm($originalSddl, $sections)
$rule = New-Object System.Security.AccessControl.RegistryAccessRule($capabilitySid, [System.Security.AccessControl.RegistryRights]::ReadKey, [System.Security.AccessControl.InheritanceFlags]::None, [System.Security.AccessControl.PropagationFlags]::None, [System.Security.AccessControl.AccessControlType]::Allow)
[void]$desiredAcl.AddAccessRule($rule)
$desiredSddl = $desiredAcl.GetSecurityDescriptorSddlForm($sections)
$record = [ordered]@{
    mode = $(if ($Apply) { 'apply-requested' } else { 'preview-only' }); scenario = $Scenario; target = 'HKCU\' + $subKey
    capability = $capabilityName; capabilitySid = $capabilitySid.Value
    rights = 'ReadKey'; inheritance = 'None'; originalDacl = $originalSddl; proposedDacl = $desiredSddl
    executionPolicyBefore = $policyBefore; executionPolicyValueKind = $kindBefore
    applied = $false; restored = $false; policyValueUnchanged = $true; childExit = $null
}
$record | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $recordPath -Encoding UTF8
if (!$Apply) { $record | ConvertTo-Json -Depth 5; return }
$rights = [System.Security.AccessControl.RegistryRights]::ReadKey -bor [System.Security.AccessControl.RegistryRights]::ChangePermissions
$key = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey($subKey, [Microsoft.Win32.RegistryKeyPermissionCheck]::ReadWriteSubTree, $rights)
$fixtureRegistryKey = 'Software\EnterprisePractiseAgentCanary\' + $trialId
$fixtureRegistryCreated = $false
$environmentCanaryName = 'EPA_P3_ENV_CANARY_' + $trialId
$environmentCanaryCreated = $false
try {
    if ($Scenario -eq 'registry-and-state') {
        $existingFixtureKey = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey($fixtureRegistryKey, $false)
        if ($null -ne $existingFixtureKey) { $existingFixtureKey.Close(); throw 'Fixture key already exists; do not modify it.' }
        $fixtureKey = [Microsoft.Win32.Registry]::CurrentUser.CreateSubKey($fixtureRegistryKey)
        $fixtureRegistryCreated = $true
        $fixtureKey.SetValue('CredentialCanary', 'synthetic-registry-canary', [Microsoft.Win32.RegistryValueKind]::String)
        $fixtureKey.Close()
        $record.fixtureRegistryKey = $fixtureRegistryKey
        $environmentKey = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Environment', $true)
        if ($null -eq $environmentKey) { throw 'Existing user Environment key unavailable; do not create it.' }
        try {
            if ($null -ne $environmentKey.GetValue($environmentCanaryName)) { throw 'Environment canary already exists; do not modify it.' }
            $environmentKey.SetValue($environmentCanaryName, 'synthetic-registry-environment-canary', [Microsoft.Win32.RegistryValueKind]::String)
            $environmentCanaryCreated = $true
        } finally { $environmentKey.Close() }
    }
    if ($key.GetAccessControl($sections).GetSecurityDescriptorSddlForm($sections) -ne $originalSddl) { throw 'DACL changed after preview; no grant applied.' }
    $key.SetAccessControl($desiredAcl); $record.applied = $true
    if ($key.GetAccessControl($sections).GetSecurityDescriptorSddlForm($sections) -ne $desiredSddl) { throw 'Grant verification failed; do not launch.' }
    $record | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $recordPath -Encoding UTF8
    & node (Join-Path $PSScriptRoot 'native-canary.mjs') --policy-key-fixture $capabilityName $Scenario
    $record.childExit = $LASTEXITCODE
} finally {
    try {
        $current = $key.GetAccessControl($sections).GetSecurityDescriptorSddlForm($sections)
        if ($current -eq $desiredSddl) {
            $restore = New-Object System.Security.AccessControl.RegistrySecurity
            $restore.SetSecurityDescriptorSddlForm($originalSddl, $sections)
            $key.SetAccessControl($restore)
            $record.restored = ($key.GetAccessControl($sections).GetSecurityDescriptorSddlForm($sections) -eq $originalSddl)
            if (!$record.restored) { throw 'Original DACL restoration not verified; stop for manual reconciliation.' }
        } elseif ($current -eq $originalSddl) { $record.restored = $true }
        else { throw 'Concurrent or uncertain DACL change detected. No blind restore; saved record requires manual reconciliation.' }
        $record.policyValueUnchanged = ($key.GetValue('ExecutionPolicy') -eq $policyBefore -and $key.GetValueKind('ExecutionPolicy').ToString() -eq $kindBefore)
        if (!$record.policyValueUnchanged) { throw 'ExecutionPolicy value changed externally; preserve evidence and stop.' }
    } finally {
        if ($environmentCanaryCreated) {
            $environmentKey = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Environment', $true)
            try {
                $record.environmentFixtureUnchanged = ($environmentKey.GetValue($environmentCanaryName) -eq 'synthetic-registry-environment-canary')
                if ($record.environmentFixtureUnchanged) { $environmentKey.DeleteValue($environmentCanaryName, $false); $record.environmentFixtureRemoved = ($null -eq $environmentKey.GetValue($environmentCanaryName)) }
                else { $record.environmentFixtureRemoved = $false }
            } finally { $environmentKey.Close() }
        }
        if ($fixtureRegistryCreated) {
            $fixtureKey = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey($fixtureRegistryKey, $false)
            try {
                $unchanged = $null -ne $fixtureKey -and $fixtureKey.GetValue('CredentialCanary') -eq 'synthetic-registry-canary' -and $fixtureKey.ValueCount -eq 1 -and $fixtureKey.SubKeyCount -eq 0
            } finally { if ($null -ne $fixtureKey) { $fixtureKey.Close() } }
            $record.fixtureRegistryUnchanged = $unchanged
            if ($unchanged) { [Microsoft.Win32.Registry]::CurrentUser.DeleteSubKey($fixtureRegistryKey, $false); $record.fixtureRegistryRemoved = $true }
            else { $record.fixtureRegistryRemoved = $false }
        }
        $record | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $recordPath -Encoding UTF8
        $key.Close()
    }
}
$record | ConvertTo-Json -Depth 5
