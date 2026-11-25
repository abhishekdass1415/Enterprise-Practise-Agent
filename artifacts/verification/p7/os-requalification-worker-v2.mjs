// Fixed backend suite, not a coding agent or model-generated command dispatcher.
import fs from 'node:fs';
import { dirname,join,parse } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { extendedSuite } from './agentuser-suite.mjs';
import { observeDispatchControl } from './dispatch-control.mjs';
import { publishJson } from './publish-json.mjs';
const bundle=dirname(import.meta.filename),m=JSON.parse(fs.readFileSync(join(bundle,'manifest.json'),'utf8'));
const hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
let control;
try{
  if(m.purpose!=='p7-os-requalification'||bundle!=='C:\\ProgramData\\EnterpriseAgentP7Check-'+m.nonce||!/^[a-f0-9]{32}$/.test(m.nonce))throw new Error('Wrong fixed suite');
  for(const [name,value]of Object.entries(m.files))if(hash(join(bundle,name))!==value)throw new Error('Staged source changed');
  for(const [file,value]of Object.entries(m.runtimes))if(hash(file)!==value)throw new Error('Runtime changed');
  const ps=join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
  const identity=JSON.parse(execFileSync(ps,['-NoProfile','-NonInteractive','-Command',"$i=[Security.Principal.WindowsIdentity]::GetCurrent();$o=Get-ItemProperty 'HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion';@{sid=$i.User.Value;admin=[Security.Principal.WindowsPrincipal]::new($i).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator);build=$o.CurrentBuildNumber;ubr=$o.UBR;edition=$o.EditionID;displayVersion=$o.DisplayVersion}|ConvertTo-Json -Compress"],{encoding:'utf8',windowsHide:true,timeout:15000}));
  if(identity.sid!==m.workerSid||identity.admin!==false||identity.build!=='26300'||identity.ubr!==9974||identity.edition!=='CoreSingleLanguage'||identity.displayVersion!=='26H2')throw new Error('Worker/baseline differs');
  const probe=JSON.parse(execFileSync(join(bundle,'wxc-exec.exe'),['--probe'],{encoding:'utf8',windowsHide:true,timeout:10000}));
  if(probe.tier!=='base-container'||probe.needsDaclAugmentation!==false||probe.probes?.baseContainerSupportsEnumeratePaths!==true)throw new Error('Required native controls unavailable');
  for(const file of ['worker.mjs','control/lease.json']){let denied=false;try{const fd=fs.openSync(join(bundle,file),'r+');fs.closeSync(fd);}catch(e){denied=['EPERM','EACCES'].includes(e.code);}if(!denied)throw new Error('Worker code/control writable');}
  control=observeDispatchControl(join(bundle,'control/lease.json'),m.nonce);
  publishJson(join(bundle,'reports/ready.json'),{nonce:m.nonce,workerSid:identity.sid,identity,pid:process.pid});
  const workspace=join(bundle,'workspace');
  const base={version:'1.0.0',containment:'processcontainer',lifecycle:{destroyOnExit:true,preservePolicy:false},process:{commandLine:'',cwd:workspace,timeout:20000,env:[`SystemRoot=${process.env.SystemRoot}`,`WINDIR=${process.env.SystemRoot}`,`LOCALAPPDATA=${workspace}`,`TEMP=${workspace}`,`TMP=${workspace}`,'GIT_OPTIONAL_LOCKS=0','GIT_ATTR_NOSYSTEM=1']},
    filesystem:{readonlyPaths:[bundle,dirname(m.node),join(process.env.SystemRoot,'System32'),join(process.env.SystemRoot,'Microsoft.NET'),join(process.env.SystemRoot,'WinSxS')],readwritePaths:[workspace],deniedPaths:[join(bundle,'authority'),join(bundle,'reports'),join(bundle,'control'),m.repository]},
    processContainer:{capabilities:['registryRead'],filesystem:{enumeratePaths:[parse(bundle).root,dirname(bundle),dirname(dirname(m.node)),process.env.SystemRoot]}},fallback:{allowDaclMutation:false},network:{egress:{default:'deny'},ingress:{default:'deny',hostLoopback:'deny'}},ui:{disable:false,clipboard:'none',injection:false},telemetry:{enabled:false}};
  const result=await extendedSuite(bundle,base,control);control.assertActive();
  publishJson(join(bundle,'reports/result.json'),{status:'p7-os-native-suite-pass',nonce:m.nonce,workerSid:identity.sid,identity,base,result});
}catch(e){publishJson(join(bundle,'reports/failure.json'),{nonce:m.nonce,status:'blocked-or-failed',reason:String(e.message).slice(0,1000)});process.exitCode=1;}
finally{control?.close();publishJson(join(bundle,'reports/stopped.json'),{nonce:m.nonce,workerSid:m.workerSid,at:new Date().toISOString()});}
