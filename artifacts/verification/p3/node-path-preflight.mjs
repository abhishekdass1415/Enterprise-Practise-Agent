// Owner-account startup diagnostic, not a cross-account or security qualification.
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { join, dirname, parse } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const helper=fileURLToPath(new URL('../../../tools/execution-helper/mxc-v1.0.1/extracted/x64/wxc-exec.exe',import.meta.url));
const probe=JSON.parse(execFileSync(helper,['--probe'],{encoding:'utf8',windowsHide:true}));
assert.equal(probe.tier,'base-container'); assert.equal(probe.probes.baseContainerSupportsEnumeratePaths,true);
const folder=mkdtempSync(join(process.env.ProgramData,'EnterpriseAgentNodePath-'));
const outside=folder+'-outside.txt';writeFileSync(outside,'synthetic-outside-metadata',{flag:'wx'});
const payload=join(folder,'payload.mjs'); writeFileSync(payload,`import {readFileSync} from 'node:fs'; let denied=false; try {readFileSync(${JSON.stringify(outside)})} catch(e) {denied=['EACCES','EPERM'].includes(e.code)}; console.log(JSON.stringify({startup:'NODE_METADATA_STARTUP_OK',outsideContentDenied:denied}));\n`,{flag:'wx'});
const system=join(process.env.SystemRoot,'System32');
const request={version:'1.0.0',containment:'processcontainer',process:{commandLine:`"${process.execPath}" "${payload}"`,cwd:folder,timeout:10000,
  env:[`SystemRoot=${process.env.SystemRoot}`,`LOCALAPPDATA=${folder}`,`TEMP=${folder}`,`TMP=${folder}`]},
  filesystem:{readwritePaths:[folder],readonlyPaths:[dirname(process.execPath),system,join(process.env.SystemRoot,'WinSxS')],deniedPaths:[]},
  processContainer:{capabilities:['registryRead'],filesystem:{enumeratePaths:[parse(folder).root,dirname(folder),dirname(dirname(process.execPath)),process.env.SystemRoot]}},
  fallback:{allowDaclMutation:false},network:{egress:{default:'deny'},ingress:{default:'deny',hostLoopback:'deny'}},ui:{disable:false,clipboard:'none',injection:false},telemetry:{enabled:false}};
const config=join(folder,'request.json');writeFileSync(config,JSON.stringify(request,null,2));
const result=spawnSync(helper,[config],{encoding:'utf8',windowsHide:true,timeout:15000});
const report={kind:'owner-only-node-startup',exitCode:result.status,stdout:result.stdout,stderr:result.stderr,folder,securityQualification:false};
writeFileSync(join(folder,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
assert.ifError(result.error);assert.equal(result.status,0);const observed=JSON.parse(result.stdout);assert.equal(observed.startup,'NODE_METADATA_STARTUP_OK');assert.equal(observed.outsideContentDenied,true);assert.equal(readFileSync(outside,'utf8'),'synthetic-outside-metadata');
