import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {LocalModel,configurationFingerprint} from '../src/model.js';
test('alpha model planning rejects authority and untracked targets without execution',async()=>{
 let mode='valid';
 const plan={outcome:'Bounded fix',paths:['sample.py'],actions:['Inspect'],checks:['Existing tests'],uncertainties:[],questions:[],research:'sample.py',design:'Small change',implementation:'Review first'};
 const server=http.createServer((req,res)=>{req.resume();req.on('end',()=>{res.setHeader('Content-Type','application/json');if(req.url==='/api/version')res.end('{"version":"test"}');else if(req.url==='/api/tags')res.end(JSON.stringify({models:[{name:'fixture',digest:'a'.repeat(64)}]}));else res.end(JSON.stringify({model:'fixture',done:true,message:{role:'assistant',content:JSON.stringify(mode==='authority'?{...plan,approved:true}:mode==='target'?{...plan,paths:['secret.txt']}:plan)}}));});});
 await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));
 const config={endpoint:`http://127.0.0.1:${(server.address() as {port:number}).port}`,model:'fixture',digest:'a'.repeat(64),runtimeVersion:'test',contextTokens:4096,approvalReference:'test',protocol:'ollama-json-alpha-plan-v1' as const};
 const model=new LocalModel(config,()=>configurationFingerprint(config));
 try{assert.deepEqual((await model.proposeAlphaPlan([{role:'user',content:'Plan only'}],['sample.py'],new AbortController().signal)).action,plan);for(mode of ['authority','target'])await assert.rejects(model.proposeAlphaPlan([{role:'user',content:'Plan only'}],['sample.py'],new AbortController().signal));const abort=new AbortController();abort.abort();await assert.rejects(model.proposeAlphaPlan([{role:'user',content:'Plan only'}],['sample.py'],abort.signal));}
 finally{await new Promise<void>((r,j)=>server.close(e=>e?j(e):r()));}
});
