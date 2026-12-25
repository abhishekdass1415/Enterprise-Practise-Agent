import Database from 'better-sqlite3';
import type {buildA2Proposal} from './a2-proposal.js';
import {alphaFingerprint,type AlphaPlan} from './alpha-plan.js';
import type {RepositoryProposal} from './repository.js';
export class AlphaStore {
 private db:Database.Database;
 constructor(file:string,readOnly=false){this.db=new Database(file,readOnly?{readonly:true,fileMustExist:true}:{});if(!readOnly){this.db.pragma('foreign_keys = ON');this.db.exec('CREATE TABLE IF NOT EXISTS alpha_events(id INTEGER PRIMARY KEY,task TEXT NOT NULL,kind TEXT NOT NULL,body TEXT NOT NULL,at TEXT NOT NULL)');}const columns=this.db.prepare('PRAGMA table_info(alpha_events)').all() as {name:string}[];if(columns.map(c=>c.name).join(',')!=='id,task,kind,body,at'){this.db.close();throw new Error('Unsupported alpha state schema; records preserved');}}
 inspect(task:string){const rows=this.db.prepare('SELECT id,kind,body,at FROM alpha_events WHERE task=? ORDER BY id').all(task) as {id:number;kind:string;body:string;at:string}[];if(!rows.length)throw new Error('Task not found');return {task,events:rows.map(r=>({...r,body:JSON.parse(r.body)})),...(rows.at(-1)?.kind==='a2-execution-intent'?{executionState:'uncertain'}:{}),authority:'Inspection only; no resume or execution approval'};}
 record(task:string,kind:string,body:unknown){const final=this.db.prepare("SELECT kind FROM alpha_events WHERE task=? AND kind IN ('human-approval','cancelled') ORDER BY id DESC LIMIT 1").get(task);if(final)throw new Error('Task has a final decision; inspect it or start a separate task');this.db.prepare('INSERT INTO alpha_events(task,kind,body,at) VALUES (?,?,?,?)').run(task,kind,JSON.stringify(body),new Date().toISOString());}
 plan(task:string,revision:number,plan:AlphaPlan,binding:unknown){const fingerprint=alphaFingerprint({task,revision,plan,binding});this.record(task,'plan',{revision,plan,binding,fingerprint});return fingerprint;}
 approve(task:string,revision:number,fingerprint:string,currentFingerprint:string,executionProposal?:ReturnType<typeof buildA2Proposal>){if(fingerprint!==currentFingerprint)throw new Error('Plan or repository context changed; new review required');const latest=this.db.prepare("SELECT body FROM alpha_events WHERE task=? AND kind='plan' ORDER BY id DESC LIMIT 1").get(task) as {body:string}|undefined;const p=latest&&JSON.parse(latest.body);if(!p||p.revision!==revision||p.fingerprint!==fingerprint||p.plan.questions.length)throw new Error('Current answered plan revision required');this.record(task,'human-approval',{revision,fingerprint,source:'human-ui',executionGranted:false,...(executionProposal ? {executionProposal} : {})});}
 saveRepairProposal(task:string,repair:{proposalFingerprint:string;reviewFingerprint:string;edit:RepositoryProposal;modelFingerprint:string}){
  this.db.transaction(()=>{
   const last=this.db.prepare('SELECT kind,body FROM alpha_events WHERE task=? ORDER BY id DESC LIMIT 1').get(task) as {kind:string;body:string}|undefined;
   const approval=last?.kind==='human-approval'?JSON.parse(last.body):null;
   if(approval?.executionProposal?.proposalFingerprint!==repair.proposalFingerprint)throw new Error('Current approved repair plan required');
   this.db.prepare('INSERT INTO alpha_events(task,kind,body,at) VALUES (?,?,?,?)')
    .run(task,'a2-model-repair-proposal',JSON.stringify(repair),new Date().toISOString());
  }).immediate();
 }
 beginCodingExecution(task:string,intent:{revision:number;proposalFingerprint:string;reviewFingerprint:string}){
  this.db.transaction(()=>{
   const [last,prior]=this.db.prepare('SELECT kind,body FROM alpha_events WHERE task=? ORDER BY id DESC LIMIT 2').all(task) as {kind:string;body:string}[];
   const approvalEvent=last?.kind==='a2-model-repair-proposal'?prior:last;
   const approval=approvalEvent?.kind==='human-approval'?JSON.parse(approvalEvent.body):null;
   if(last?.kind==='a2-model-repair-proposal'&&JSON.parse(last.body).reviewFingerprint!==intent.reviewFingerprint){
    throw new Error('Execution differs from the recorded repair review');
   }
   if(!approval||approval.revision!==intent.revision||approval.executionProposal?.proposalFingerprint!==intent.proposalFingerprint||
      !/^[a-f0-9]{64}$/.test(intent.reviewFingerprint))throw new Error('Fresh approval for the reviewed proposal required');
   this.db.prepare('INSERT INTO alpha_events(task,kind,body,at) VALUES (?,?,?,?)')
    .run(task,'a2-execution-intent',JSON.stringify(intent),new Date().toISOString());
  }).immediate();
 }
 saveCodingResult(task:string,result:{revision:number;proposalFingerprint:string;reviewFingerprint:string;verification:'verified'|'unverified'|'failed';diff:string;cancelRequested?:boolean;cancellationSha256?:string}){
  this.db.transaction(()=>{
   const last=this.db.prepare('SELECT kind,body FROM alpha_events WHERE task=? ORDER BY id DESC LIMIT 1').get(task) as {kind:string;body:string}|undefined;
   const intent=last?.kind==='a2-execution-intent'?JSON.parse(last.body):null;
   if(!intent||intent.revision!==result.revision||intent.proposalFingerprint!==result.proposalFingerprint||
      intent.reviewFingerprint!==result.reviewFingerprint){
    throw new Error('Coding result does not match the current reviewed proposal');
   }
   this.db.prepare('INSERT INTO alpha_events(task,kind,body,at) VALUES (?,?,?,?)')
    .run(task,'a2-coding-result',JSON.stringify(result),new Date().toISOString());
  }).immediate();
 }
 close(){this.db.close();}
}
