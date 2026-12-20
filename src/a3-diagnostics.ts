import {configurationFingerprint, LocalModel, modelConfiguration, type ModelConfiguration} from './model.js';
import {readEffectiveSetupPolicy, readSetupJson, requireSetupPermission, SetupBlocked,
  type EffectiveSetupPolicy, type SetupFinding} from './a3-policy.js';

export function readSetupModel(file:string):Readonly<ModelConfiguration> {
  try { return modelConfiguration(readSetupJson(file)); }
  catch {
    throw new SetupBlocked({status:'blocked',reason:'The selected local model configuration is unreadable or invalid.',
      nextStep:'Select a physical configuration file approved by the administrator.'});
  }
}

export async function inspectSetupModel(model:LocalModel, signal?:AbortSignal):Promise<SetupFinding> {
  try {
    await model.inspectConfiguration(signal);
    return {status:'ready',reason:'Approved model and runtime identity match.',nextStep:'Continue with plan review.'};
  } catch(error) {
    signal?.throwIfAborted();
    if (error instanceof SetupBlocked) return error.finding;
    const mismatch=error instanceof Error && error.message.startsWith('Configured model/runtime missing or changed;');
    return mismatch
      ? {status:'blocked',reason:'The live model or runtime identity differs from the approved configuration.',nextStep:'Restore the approved model and runtime or obtain approval for a revised configuration.'}
      : {status:'blocked',reason:'The approved local model service did not return a usable identity.',nextStep:'Start or check the approved local service, then retry diagnostics.'};
  }
}

export function requireReady(finding:SetupFinding):void {
  if (finding.status!=='ready') throw new SetupBlocked(finding);
}

export function currentSetupPolicy(repository:string, approved:EffectiveSetupPolicy):EffectiveSetupPolicy {
  const current=readEffectiveSetupPolicy(repository);
  if (current.fingerprint!==approved.fingerprint) {
    throw new SetupBlocked({status:'blocked',reason:'Effective policy changed after the session began.',
      nextStep:'Open a fresh session and review the plan under the current policy.'});
  }
  return current;
}

export async function diagnoseSetup(repository?:string, configFile?:string, worker?:()=>SetupFinding) {
  let policy:EffectiveSetupPolicy;
  try { policy=readEffectiveSetupPolicy(repository); }
  catch(error) {
    if (!(error instanceof SetupBlocked)) throw error;
    return {status:'blocked',policy:error.finding,generalRepositoryExecution:'blocked'};
  }
  let model:SetupFinding={status:'not-selected',reason:'No model configuration selected.',
    nextStep:'Run --doctor with --repository and --model-config to inspect an approved configuration.'};
  if (configFile) {
    try {
      const config=readSetupModel(configFile);
      requireSetupPermission(policy,'modelContext',config);
      model=await inspectSetupModel(new LocalModel(config,()=>{
        requireSetupPermission(repository?currentSetupPolicy(repository,policy):policy,'modelContext',config);
        return configurationFingerprint(config);
      }));
    } catch(error) {
      if (!(error instanceof SetupBlocked)) throw error;
      model=error.finding;
    }
  }
  let nativeWorker:SetupFinding={status:'not-selected',reason:'No qualified worker profile selected.',
    nextStep:'Add --worker-profile with an installed qualification flag.'};
  if (worker) {
    try {
      requireSetupPermission(policy,'nativeWorker');
      nativeWorker=worker();
    } catch(error) {
      if (!(error instanceof SetupBlocked)) throw error;
      nativeWorker=error.finding;
    }
  }
  const findings=[model,nativeWorker];
  const status=findings.some(finding=>finding.status==='blocked')?'blocked'
    :findings.some(finding=>finding.status==='unknown')?'unknown'
    :model.status==='ready' && (!worker || nativeWorker.status==='ready')?'ready':'incomplete';
  return {status,policy:{status:'ready',reason:'Protected machine policy loaded.',nextStep:'Inspect the selected setup.',
    decisions:policy.decisions},model,nativeWorker,generalRepositoryExecution:'blocked'};
}
