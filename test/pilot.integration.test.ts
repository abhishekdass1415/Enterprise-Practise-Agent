import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { LocalModel, configurationFingerprint } from '../src/model.js';

test('P7 explicit replacement protocol binds one file/hash and rejects authority, stale/missing/ambiguous edits',async()=>{
  const source="prefix\nif file_path.endswith('.csv'):\n    existing()\nsuffix\n",hash=createHash('sha256').update(source).digest('hex');
  const path='backend/services/dataset_service.py';let mode='valid',calls=0,expectedPath=path;
  const server=http.createServer((req,res)=>{let raw='';req.on('data',b=>raw+=b);req.on('end',()=>{
    res.setHeader('Content-Type','application/json');
    if(req.url==='/api/version'){res.end('{"version":"test"}');return;}
    if(req.url==='/api/tags'){res.end(JSON.stringify({models:[{name:'fixture:1',digest:'b'.repeat(64)}]}));return;}
    calls++;const request=JSON.parse(raw);assert.equal(request.format.properties.path.enum[0],expectedPath);assert.equal(request.format.properties.beforeSha256.enum[0],hash);assert.equal(request.options.num_predict,2048);
    if(mode==='bound')assert.deepEqual(request.format.properties.before.enum,["if file_path.endswith('.csv'):"]);
    const value:any={kind:'replace',path:expectedPath,beforeSha256:hash,before:"if file_path.endswith('.csv'):",after:"if Path(file_path).suffix.lower() == '.csv':"};
    if(mode==='wrong-path')value.path='notes.txt';if(mode==='stale')value.beforeSha256='a'.repeat(64);if(mode==='missing')value.before='missing';if(mode==='ambiguous')value.before='\n';if(mode==='authority')value.approved=true;if(mode==='unchanged')value.after=value.before;if(mode==='literal')value.after='$& literal';
    res.end(JSON.stringify({model:'fixture:1',done:true,done_reason:mode==='length'?'length':'stop',message:{role:'assistant',content:JSON.stringify(value)}}));
  });});
  await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));
  const config={endpoint:`http://127.0.0.1:${(server.address() as any).port}`,model:'fixture:1',digest:'b'.repeat(64),runtimeVersion:'test',contextTokens:4096,approvalReference:'author-test-only',protocol:'ollama-json-bounded-replacement-v1' as const};
  let approval:string|null=configurationFingerprint(config);const model=new LocalModel(config,()=>approval);const messages=[{role:'user' as const,content:'Public replacement fixture'}];
  try{
    const result=await model.proposeReplacement(messages,path,hash,source,new AbortController().signal);assert.equal(result.action.kind,'edit');assert.equal((result.action as any).content,source.replace("if file_path.endswith('.csv'):","if Path(file_path).suffix.lower() == '.csv':"));
    mode='bound';await model.proposeReplacement(messages,path,hash,source,new AbortController().signal,"if file_path.endswith('.csv'):");
    await assert.rejects(model.proposeReplacement(messages,path,hash,source,new AbortController().signal,'missing'),/anchor/);
    for(mode of ['wrong-path','stale','missing','ambiguous','authority','unchanged','length'])await assert.rejects(model.proposeReplacement(messages,path,hash,source,new AbortController().signal));
    mode='literal';const literal=await model.proposeReplacement(messages,path,hash,source,new AbortController().signal);assert.ok((literal.action as any).content.includes('$& literal'));
    const before=calls;await assert.rejects(model.proposeReplacement(messages,'other.py',hash,source,new AbortController().signal));await assert.rejects(model.proposeReplacement(messages,path,'a'.repeat(64),source,new AbortController().signal));assert.equal(calls,before);
    approval=null;await assert.rejects(model.proposeReplacement(messages,path,hash,source,new AbortController().signal),/approval/);
    const alphaConfig={...config,protocol:'ollama-json-a2-python-replacement-v1' as const};
    const alpha=new LocalModel(alphaConfig,()=>configurationFingerprint(alphaConfig));
    expectedPath='src/readers/csv_loader.py';mode='valid';
    const proposal=await alpha.proposeReplacement(messages,expectedPath,hash,source,new AbortController().signal);
    assert.equal(proposal.action.kind==='edit'&&proposal.action.path,expectedPath);
    const beforeDenied=calls;
    for(const denied of ['../outside.py','src/readers/notes.txt']) {
      await assert.rejects(alpha.proposeReplacement(messages,denied,hash,source,new AbortController().signal));
    }
    assert.equal(calls,beforeDenied);
  }finally{await new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}
});
