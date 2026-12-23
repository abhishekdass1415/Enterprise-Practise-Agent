import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {closeSync, fstatSync, lstatSync, openSync, readSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {configurationFingerprint, type ModelConfiguration} from './model.js';
import {parseEvidenceAccessPolicy} from './evidence-access-policy.js';
import {documentationSourceId, parseDocumentationSources} from './documentation-source-policy.js';

type Capability = 'modelContext' | 'nativeWorker';
type Source = 'organization' | 'project' | 'developer';
const capabilities = ['modelContext', 'nativeWorker'] as const;

export type SetupFinding = {
  status:'ready'|'blocked'|'unknown'|'not-selected';
  reason:string;
  nextStep:string;
};

export class SetupBlocked extends Error {
  constructor(readonly finding:SetupFinding) {
    super(finding.reason + ' ' + finding.nextStep);
  }
}

function blocked(reason:string,nextStep:string):never {
  throw new SetupBlocked({status:'blocked',reason,nextStep});
}

function object(value:unknown):value is Record<string,unknown> {
  return !!value && typeof value==='object' && !Array.isArray(value);
}

export function readSetupJson(file:string):unknown {
  const entry=lstatSync(file);
  if (!entry.isFile() || entry.isSymbolicLink() || entry.nlink!==1) throw new Error('Expected a physical setup file');
  const fd=openSync(file,'r');
  try {
    const stat=fstatSync(fd);
    if (!stat.isFile() || stat.nlink!==1 || stat.ino!==entry.ino || stat.dev!==entry.dev) throw new Error('Setup file changed');
    const bytes=Buffer.alloc(16385);
    let size=0;
    while(size<bytes.length){
      const count=readSync(fd,bytes,size,bytes.length-size,null);
      if(!count)break;
      size+=count;
    }
    if(size===bytes.length)throw new Error('Setup file too large');
    return JSON.parse(bytes.subarray(0,size).toString('utf8').replace(/^\uFEFF/,''));
  } finally {
    closeSync(fd);
  }
}

export function resolveSetupPolicy(organization:unknown, project:unknown={}, developer:unknown={}) {
  if (!object(organization) || Object.keys(organization).some(key=>
        !['modelContext','modelFingerprints','nativeWorker','version','evidence','documentationSources'].includes(key))
      || organization.version!==1 || typeof organization.modelContext!=='boolean' || typeof organization.nativeWorker!=='boolean'
      || !Array.isArray(organization.modelFingerprints) || organization.modelFingerprints.length>32
      || !organization.modelFingerprints.every(value=>typeof value==='string' && /^[a-f0-9]{64}$/.test(value))
      || (organization.modelContext && !organization.modelFingerprints.length)) {
    blocked('Mandatory organization policy is malformed.', 'Ask the administrator to repair the approved machine policy.');
  }
  const decisions={
    modelContext:{allowed:organization.modelContext,sources:['organization'] as Source[]},
    nativeWorker:{allowed:organization.nativeWorker,sources:['organization'] as Source[]},
  };
  let evidence;
  try { evidence=parseEvidenceAccessPolicy(organization.evidence); }
  catch { blocked('Mandatory evidence access policy is malformed.', 'Ask the administrator to repair the approved machine policy.'); }
  let documentationSources;
  try { documentationSources=parseDocumentationSources(organization.documentationSources); }
  catch { blocked('Mandatory documentation source policy is malformed.', 'Ask the administrator to repair the approved machine policy.'); }
  for (const [source,value] of [['project',project],['developer',developer]] as const) {
    if (!object(value) || Object.entries(value).some(([key,setting])=>{
      if (key==='disabledDocumentationSources') {
        return !Array.isArray(setting) || setting.length>32 || !setting.every(documentationSourceId);
      }
      return setting!==false || (!capabilities.some(capability=>capability===key)
        && !['evidenceInspect','evidenceExport','documentation'].includes(key));
    })) {
      blocked('Invalid '+source+' preferences.', 'Use recognized restrictions and approved source IDs.');
    }
    for (const capability of capabilities) if (value[capability]===false) {
      decisions[capability].allowed=false;
      decisions[capability].sources.push(source);
    }
    if (value.evidenceInspect===false) evidence.inspect=false;
    if (!evidence.inspect || value.evidenceExport===false) evidence.export=false;
    if (value.documentation===false) documentationSources=Object.freeze([]);
    if (Array.isArray(value.disabledDocumentationSources)) {
      const disabled=new Set(value.disabledDocumentationSources);
      documentationSources=Object.freeze(documentationSources.filter(entry=>!disabled.has(entry.id)));
    }
  }
  const modelFingerprints=[...new Set(organization.modelFingerprints as string[])].sort();
  const fingerprint=createHash('sha256').update(JSON.stringify([
    organization.modelContext,organization.nativeWorker,modelFingerprints,decisions,
    ...(organization.evidence===undefined?[]:[evidence]),
    ...(organization.documentationSources===undefined?[]:[{documentationSources}]),
  ])).digest('hex');
  return {decisions,modelFingerprints,fingerprint,evidence,documentationSources};
}

export type EffectiveSetupPolicy = ReturnType<typeof resolveSetupPolicy>;

export function requireSetupPermission(policy:EffectiveSetupPolicy, capability:Capability, config?:ModelConfiguration):void {
  if (!policy.decisions[capability].allowed) {
    blocked(capability==='modelContext'?'Model context is blocked by effective policy.':'Native worker dispatch is blocked by effective policy.',
      'Review the organization policy and applicable project and developer restrictions.');
  }
  if (capability==='modelContext' && (!config || !policy.modelFingerprints.includes(configurationFingerprint(config)))) {
    blocked('The selected model configuration is not approved by organization policy.', 'Select an explicitly approved configuration.');
  }
}

export function readWindowsOrganizationPolicy():unknown {
  if (process.platform!=='win32' || !process.env.SystemRoot) {
    blocked('Windows machine policy inspection is unavailable.', 'Use the supported Windows setup.');
  }
  const command=String.raw`
$ErrorActionPreference='Stop'
$machine=[Microsoft.Win32.RegistryKey]::OpenBaseKey('LocalMachine','Registry64')
$software=$null
$location=$null
try {
$software=$machine.OpenSubKey('SOFTWARE',$false)
if(!$software){throw 'Machine policy parent unavailable'}
$location=$software.OpenSubKey('EnterprisePractiseAgent',$false)
if(!$location){ '{"status":"missing"}'; return }
$trusted=@('S-1-5-18','S-1-5-32-544','S-1-5-80-956008885-3418522649-1831038044-1853292631-2271478464')
foreach($key in @($software,$location)){
  $sections=[Security.AccessControl.AccessControlSections]::Owner -bor [Security.AccessControl.AccessControlSections]::Access
  $acl=$key.GetAccessControl($sections)
  $owner=$acl.GetOwner([Security.Principal.SecurityIdentifier]).Value
  if($trusted -notcontains $owner){ '{"status":"untrusted"}'; return }
  foreach($rule in $acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier])){
    if($rule.AccessControlType -eq 'Allow' -and ([int]$rule.RegistryRights -band 0x500D0026) -and
       $rule.IdentityReference.Value -ne 'S-1-3-0' -and $trusted -notcontains $rule.IdentityReference.Value){
      '{"status":"untrusted"}'; return
    }
  }
}
$policy=$location.GetValue('PolicyJson',$null,[Microsoft.Win32.RegistryValueOptions]::DoNotExpandEnvironmentNames)
if($null -eq $policy){ '{"status":"missing"}'; return }
if($policy -isnot [string] -or [Text.Encoding]::UTF8.GetByteCount($policy) -gt 16384){ '{"status":"malformed"}'; return }
@{status='ready';policy=$policy}|ConvertTo-Json -Compress
} finally {
  if($location){$location.Dispose()}
  if($software){$software.Dispose()}
  $machine.Dispose()
}
`;
  let result:{status:string;policy?:string};
  try {
    const exe=join(process.env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
    result=JSON.parse(execFileSync(exe,['-NoProfile','-NonInteractive','-Command',command],
      {encoding:'utf8',timeout:10000,maxBuffer:131072,windowsHide:true,stdio:['ignore','pipe','pipe']}));
  } catch {
    blocked('Mandatory organization policy could not be inspected.', 'Ask the administrator to check machine policy access.');
  }
  if (result.status!=='ready') {
    const reason=result.status==='missing'?'Mandatory organization policy is missing.'
      :result.status==='untrusted'?'Machine policy permissions or owner are untrusted.':'Mandatory organization policy is malformed.';
    blocked(reason,'Ask the administrator to check HKLM\\SOFTWARE\\EnterprisePractiseAgent.');
  }
  try { return JSON.parse(result.policy ?? ''); }
  catch { blocked('Mandatory organization policy is malformed.', 'Ask the administrator to repair the approved machine policy.'); }
}

export function readEffectiveSetupPolicy(repository?:string):EffectiveSetupPolicy {
  const organization=readWindowsOrganizationPolicy();
  const preferences=(file:string,source:'project'|'developer')=>{
    try { return readSetupJson(file); }
    catch(error) {
      if ((error as NodeJS.ErrnoException).code==='ENOENT') return {};
      blocked('Could not read '+source+' preferences.', 'Check that the preferences file is a small, physical JSON file.');
    }
  };
  const name='.enterprise-agent-preferences.json';
  return resolveSetupPolicy(organization,repository?preferences(join(repository,name),'project'):{},
    preferences(join(homedir(),name),'developer'));
}
