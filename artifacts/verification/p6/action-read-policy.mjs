import path from 'node:path';
import { parseLanguageAction } from './language-fixtures.mjs';
const key = p => p.replaceAll('/', '\\').toLowerCase();
const within = (file, root) => key(file) === key(root) || key(file).startsWith(key(root) + '\\');
// A subset of the reviewed inventory for one fixed action, never additional access.
export function actionReads(m, action) {
  parseLanguageAction(action);
  const runtimeFiles = m.runtimeReadFiles.filter(f => key(f).startsWith('node_modules\\'));
  const roots = [];
  if (action.kind === 'verify') {
    if (action.language === 'python') runtimeFiles.push(...m.pythonReadFiles);
    if (['rust', 'typescript'].includes(action.language)) runtimeFiles.push(...m.runtimeReadFiles.filter(f => key(f).startsWith('runtime\\' + action.language + '\\')));
    if (['c', 'cpp', 'rust'].includes(action.language)) {
      roots.push(m.tools.msvcBin, ...m.tools.libPaths);
      if (action.language !== 'rust') roots.push(...m.tools.includePaths.filter(p => !/\\(?:shared|um)$/i.test(key(p))));
    }
    if (action.language === 'java') roots.push(...m.readonlyRoots.filter(p => /\\java\\jdk-24\\(?:bin|lib|conf)$/i.test(key(p))));
    if (action.language === 'csharp') roots.push(...m.readonlyRoots.filter(p => key(p).includes('\\dotnet\\')));
  }
  if (action.kind === 'diff') {
    const gitRoot = path.win32.dirname(path.win32.dirname(m.git));
    roots.push(path.win32.join(gitRoot, 'cmd'), path.win32.join(gitRoot, 'mingw64/bin'));
  }
  for (const root of roots) if (!m.readonlyRoots.some(approved => within(root, approved))) throw new Error('Selected runtime root exceeds reviewed inventory');
  for (const file of runtimeFiles) if (!m.runtimeReadFiles.includes(file)) throw new Error('Selected bundled dependency is not inventoried');
  const externalFiles = m.externalReadFiles.filter(file => roots.some(root => within(file, root))
    || (action.kind === 'verify' && action.language === 'csharp' && path.win32.dirname(key(file)) === key(path.win32.dirname(m.tools.dotnet))));
  const bundle = 'C:\\ProgramData\\EnterpriseAgentP6-' + m.nonce;
  const bundledRoots = new Set();
  for (const file of runtimeFiles) {
    if (path.win32.isAbsolute(file) || file.includes('..')) throw new Error('Invalid bundled dependency path');
    let parent = path.win32.dirname(file);
    while (parent !== '.') { bundledRoots.add(path.win32.join(bundle, parent)); parent = path.win32.dirname(parent); }
  }
  return { roots, bundledRoots: [...bundledRoots], runtimeFiles: [...new Set(runtimeFiles)], externalFiles };
}
