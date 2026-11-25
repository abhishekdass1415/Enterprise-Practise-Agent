// Same readonly file inventory as preparation, using Node to avoid per-file PowerShell process overhead.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
const bundle = process.argv[2];
if (!/^C:\\ProgramData\\EnterpriseAgentP6-[a-f0-9]{32}$/.test(bundle)) throw new Error('Explicit disposable P6 bundle required');
const request = JSON.parse(fs.readFileSync(path.join(bundle, 'runtime-inventory-request.json'), 'utf8'));
if (request.bundle !== bundle || !Array.isArray(request.roots) || request.roots.length > 25) throw new Error('Invalid runtime inventory request');
const dependencies = {}, externalReadFiles = [], runtimeReadFiles = [];
function walk(root, output, relative) {
  if (fs.lstatSync(root).isSymbolicLink()) throw new Error('Linked runtime directory refused');
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const file = path.join(root, entry.name); if (entry.isSymbolicLink()) throw new Error('Linked runtime dependency refused');
    if (entry.isDirectory()) walk(file, output, relative);
    else if (entry.isFile()) { dependencies[file] = createHash('sha256').update(fs.readFileSync(file)).digest('hex'); output.push(relative ? path.relative(bundle, file) : file); }
    else throw new Error('Unsupported runtime dependency');
  }
}
for (const root of request.roots) { if (!/^C:\\Program Files(?: \(x86\))?\\/.test(root)) throw new Error('Unexpected external runtime root'); walk(root, externalReadFiles, false); }
for (const root of ['runtime', 'node_modules']) walk(path.join(bundle, root), runtimeReadFiles, true);
fs.writeFileSync(path.join(bundle, 'dependency-inventory.json'), JSON.stringify(dependencies), { flag: 'wx' });
fs.writeFileSync(path.join(bundle, 'runtime-inventory-result.json'), JSON.stringify({ externalReadFiles, runtimeReadFiles, fileCount: Object.keys(dependencies).length }), { flag: 'wx' });
console.log(JSON.stringify({ status: 'readonly-runtime-files-inventoried', fileCount: Object.keys(dependencies).length }));
