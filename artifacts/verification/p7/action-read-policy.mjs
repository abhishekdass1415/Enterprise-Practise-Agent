import path from 'node:path';
import { publicAction } from './public-action.mjs';
export function actionReads(m, proposal) {
  const action=publicAction(proposal),runtimeFiles=['edit','verify'].includes(action.kind)?m.runtimeReadFiles:[],bundledRoots=new Set();
  const bundle='C:\\ProgramData\\EnterpriseAgentP7-'+m.nonce;
  for(const file of runtimeFiles){
    if(path.win32.isAbsolute(file)||file.split(/[\\/]/).includes('..'))throw new Error('Invalid bundled read inventory');
    let parent=path.win32.dirname(file);while(parent!=='.'){bundledRoots.add(path.win32.join(bundle,parent));parent=path.win32.dirname(parent);}
  }
  const roots=action.kind==='diff'?m.gitRoots:[];
  if(roots.some(p=>!m.readonlyRoots.includes(p)))throw new Error('Read policy exceeds reviewed roots');
  const externalFiles=action.kind==='diff'?m.externalReadFiles:[];
  return {roots,bundledRoots:[...bundledRoots],runtimeFiles,externalFiles};
}
