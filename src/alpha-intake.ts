import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {repositoryPath} from './repository.js';

const digest=(bytes:Buffer|string)=>createHash('sha256').update(bytes).digest('hex');
export function readAlphaGit(directory:string,args:string[],environment=process.env):Buffer {
 return execFileSync('git',['--no-pager','-c','core.fsmonitor=false','-c','core.hooksPath=NUL',...args],{cwd:directory,env:{...environment,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'},stdio:['ignore','pipe','pipe'],timeout:10000,maxBuffer:1024*1024,windowsHide:true});
}
export type AlphaRepository={root:string;branch:string;head:string|null;changes:string;tracked:string[];fingerprint:string};
export function inspectAlphaRepository(directory:string,environment=process.env,ignoreSubmodules=false):AlphaRepository {
 const location=fs.realpathSync(directory);
 const git=(root:string,args:string[])=>readAlphaGit(root,args,environment);
 const root=fs.realpathSync(git(location,['rev-parse','--show-toplevel']).toString().trim());
 let branch:string;try{branch=git(root,['symbolic-ref','--quiet','--short','HEAD']).toString().trim();}catch{branch='(detached)';}
 let head:string|null;try{head=git(root,['rev-parse','--verify','HEAD']).toString().trim();}catch{head=null;}
 const changes=git(root,['status','--porcelain=v1','-z','--untracked-files=normal',
  ...(ignoreSubmodules?['--ignore-submodules=all']:[])]).toString();
 const tracked=git(root,['ls-files','-z','--cached']).toString().split('\0').filter(Boolean);
 const fingerprint=digest(JSON.stringify({root,branch,head,changes}));
 return {root,branch,head,changes,tracked,fingerprint};
}
export function readAlphaContext(repository:AlphaRepository,selected:string[]) {
 if(!selected.length||selected.length>8||new Set(selected).size!==selected.length)throw new Error('Select one to eight distinct tracked text files');
 let total=0;
 return selected.map(name=>{
  repositoryPath(name);
  if(!repository.tracked.includes(name)||/(^|\/)(?:\.env[^/]*|.*\.(?:pem|key|pfx|p12)|credentials[^/]*|id_rsa|id_ed25519)$/i.test(name))throw new Error('Protected or untracked context file');
  let file=repository.root;
  for(const part of name.split('/')){file=path.join(file,part);if(fs.lstatSync(file).isSymbolicLink())throw new Error('Linked context path');}
  const before=fs.lstatSync(file);if(!before.isFile()||before.nlink!==1||before.size>16000)throw new Error('Unsupported context file');
  const fd=fs.openSync(file,'r');let bytes:Buffer;try{const opened=fs.fstatSync(fd);if(opened.dev!==before.dev||opened.ino!==before.ino||opened.size>16000)throw new Error('Context changed during read');bytes=fs.readFileSync(fd);}finally{fs.closeSync(fd);}
  total+=bytes.length;if(total>10000||bytes.includes(0))throw new Error('Context exceeds text/size boundary');
  const content=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  if(/-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|AKIA[0-9A-Z]{16}|(?:password|api[_-]?key|secret|token)\s*[:=]\s*["'][^"'\r\n]{8,}["']/i.test(content))throw new Error('Potential credential material; context blocked before inference');
  return {path:name,sha256:digest(bytes),content};
 });
}
