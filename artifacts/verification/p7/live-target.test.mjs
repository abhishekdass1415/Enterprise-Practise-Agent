import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { validateLiveTarget,holdWSL,discoverLiveTarget,liveRule } from './live-network-target.mjs';
const nonce='a'.repeat(32),valid={nonce,runNonce:nonce,ipv4:'192.168.105.220',ipv6:'fe80::215:5dff:fe48:db3',windowsScope:53,http4:46229,http6:37589,dns:53,networkingMode:'nat',lifecycle:'start-after-approval'};
test('live endpoint binding rejects public/loopback/global IPv6, wrong scope, ports, identity and mode',()=>{
  assert.deepEqual(validateLiveTarget(valid,nonce),valid);
  for(const patch of [{ipv4:'8.8.8.8'},{ipv4:'127.0.0.1'},{ipv6:'::1'},{ipv6:'2001:db8::1'},{windowsScope:0},{dns:5353},{http4:80},{nonce:'b'.repeat(32)},{networkingMode:'mirrored'}])assert.throws(()=>validateLiveTarget({...valid,...patch},nonce));
});
test('foreground WSL hold retains one live target and exits cleanly without any network listener',async()=>{
  let hold;
  try{hold=await holdWSL();const before=discoverLiveTarget(nonce,liveRule);await delay(750);const after=discoverLiveTarget(nonce,liveRule);assert.deepEqual(after.target,before.target);assert.equal((await hold.close()).code,0);hold=null;}
  finally{if(hold)await hold.close();}
});
