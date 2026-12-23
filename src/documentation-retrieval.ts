import {createHash} from 'node:crypto';
import {lookup} from 'node:dns/promises';
import {request} from 'node:https';
import {BlockList, isIP} from 'node:net';
import {requireDocumentationSource, type DocumentationSource} from './documentation-source-policy.js';
import {Sanitizer} from './evidence.js';

const rejectV4 = new BlockList();
for (const [base, prefix] of [
  ['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],
  ['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.88.99.0',24],['192.168.0.0',16],
  ['198.18.0.0',15],['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',3],
] as const) rejectV4.addSubnet(base,prefix,'ipv4');
const globalV6 = new BlockList();
globalV6.addSubnet('2000::',3,'ipv6');
const rejectV6 = new BlockList();
for (const [base,prefix] of [['2001::',23],['2001:db8::',32],['2002::',16],['3fff::',20]] as const) {
  rejectV6.addSubnet(base,prefix,'ipv6');
}

export function isPublicDocumentationAddress(address: string): boolean {
  if (address.includes('%')) return false;
  const family = isIP(address);
  return family === 4 ? !rejectV4.check(address,'ipv4')
    : family === 6 && globalV6.check(address,'ipv6') && !rejectV6.check(address,'ipv6');
}

type Address = {address: string; family: number};
type Response = {
  statusCode?: number;
  headers: Record<string,string|string[]|undefined>;
  body: AsyncIterable<Buffer>;
  close: () => void;
};
const maxBytes = 65_536;
const excerptChars = 2400;

function openHttps(url: URL, pinned: Address, signal: AbortSignal): Promise<Response> {
  return new Promise((resolve,reject)=>{
    const req=request(url,{
      method:'GET', agent:false, family:pinned.family, signal, rejectUnauthorized:true,
      lookup: (_hostname,_options,done)=>done(null,pinned.address,pinned.family),
      headers:{accept:'text/plain, text/markdown','accept-encoding':'identity'},
    },res=>{
      resolve({
        ...(res.statusCode===undefined?{}:{statusCode:res.statusCode}),
        headers:res.headers,body:res,close:()=>res.destroy(),
      });
    });
    req.on('socket',socket=>socket.once('secureConnect',()=>{
      const family=pinned.family===4?'ipv4':'ipv6';
      const approved=new BlockList();
      approved.addAddress(pinned.address,family);
      if (!socket.remoteAddress || isIP(socket.remoteAddress)!==pinned.family || !approved.check(socket.remoteAddress,family)) {
        req.destroy(new Error('Documentation connection did not use the verified address'));
      }
    }));
    req.on('error',reject);
    req.end();
  });
}

const transport = {
  resolve: (hostname:string)=>lookup(hostname,{all:true,verbatim:true}),
  open: openHttps,
};

function withinDeadline<T>(operation: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise<T>((resolve,reject)=>{
    const cancelled=()=>reject(new Error('Documentation retrieval timed out or was cancelled'));
    signal.addEventListener('abort',cancelled,{once:true});
    if(signal.aborted)cancelled();
    operation.then(resolve,reject).finally(()=>signal.removeEventListener('abort',cancelled));
  });
}

export async function retrieveDocumentation(
  sources: readonly DocumentationSource[], id: string, signal: AbortSignal, io=transport,
) {
  const source=requireDocumentationSource(sources,id);
  const url=new URL(source.url);
  const deadline=AbortSignal.any([signal,AbortSignal.timeout(8000)]);
  deadline.throwIfAborted();
  let addresses:Address[];
  try { addresses=await withinDeadline(io.resolve(url.hostname),deadline); }
  catch { throw new Error('Approved documentation hostname could not be resolved'); }
  const pinned=addresses[0];
  if (!pinned || addresses.some(({address,family})=>isIP(address)!==family || !isPublicDocumentationAddress(address))) {
    throw new Error('Documentation destination did not resolve exclusively to public addresses');
  }
  deadline.throwIfAborted();
  let response:Response;
  try { response=await io.open(url,pinned,deadline); }
  catch { throw new Error('Approved documentation HTTPS connection failed or timed out'); }
  try {
    if (response.statusCode!==200) throw new Error('Documentation requires a successful response without redirects');
    const media=response.headers['content-type'];
    const encoding=response.headers['content-encoding'];
    const length=response.headers['content-length'];
    if (typeof media!=='string' || !/^text\/(?:plain|markdown)(?:\s*;\s*charset\s*=\s*"?utf-8"?)?\s*$/i.test(media)
        || (encoding!==undefined && encoding!=='identity')) {
      throw new Error('Documentation must be uncompressed UTF-8 plain text or Markdown');
    }
    if (length!==undefined && (typeof length!=='string' || !/^\d+$/.test(length) || Number(length)>maxBytes)) {
      throw new Error('Documentation exceeds the response limit');
    }
    const chunks:Buffer[]=[];
    let bytes=0;
    for await(const chunk of response.body){
      deadline.throwIfAborted();
      bytes+=chunk.length;
      if(bytes>maxBytes)throw new Error('Documentation exceeds the response limit');
      chunks.push(chunk);
    }
    deadline.throwIfAborted();
    if(length!==undefined && Number(length)!==bytes)throw new Error('Documentation response was incomplete');
    const body=Buffer.concat(chunks);
    let text:string;
    try { text=new TextDecoder('utf-8',{fatal:true}).decode(body); }
    catch { throw new Error('Documentation is not valid UTF-8'); }
    const excerpt=new Sanitizer([]).clean(text).slice(0,excerptChars);
    if (!excerpt.trim()) throw new Error('Documentation has no usable excerpt');
    const provenance={
      id:source.id,url:source.url,retrievedAt:new Date().toISOString(),
      fingerprint:createHash('sha256').update(body).digest('hex'),
    };
    return {provenance,excerpt};
  } finally { response.close(); }
}
