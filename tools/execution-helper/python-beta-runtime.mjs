import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {lstatSync, readdirSync, readFileSync, realpathSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const runtimeEntries = ['python.exe', 'python3.dll', 'python312.dll', 'vcruntime140.dll',
  'vcruntime140_1.dll', 'DLLs', 'Lib', 'LICENSE.txt'];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

// The fixture provisions the standard-library runtime only.
export function inventoryPythonRuntime(executable) {
  const root = dirname(resolve(executable));
  const files = [];
  let bytes = 0;
  function scan(relative) {
    const path = join(root, relative);
    assert.equal(realpathSync(path).toLowerCase(), path.toLowerCase(), 'Linked Python runtime path');
    const info = lstatSync(path);
    assert.ok(!info.isSymbolicLink(), 'Linked Python runtime path');
    if (info.isDirectory()) {
      for (const entry of readdirSync(path).sort()) {
        if (!(relative === 'Lib' && entry === 'site-packages')) scan(relative + '/' + entry);
      }
      return;
    }
    assert.ok(info.isFile() && info.nlink === 1 && info.size <= 32 * 1024 * 1024, 'Unsupported Python runtime entry');
    bytes += info.size;
    assert.ok(files.length < 10000 && bytes <= 256 * 1024 * 1024, 'Python runtime inventory limit exceeded');
    const content = readFileSync(path);
    assert.equal(content.length, info.size, 'Python runtime changed while reading');
    files.push({path: relative, bytes: info.size, sha256: hash(content)});
  }
  runtimeEntries.sort().forEach(scan);
  return {schema: 'windows-python-stdlib-runtime-v1', sha256: hash(JSON.stringify(files)), files: files.length, bytes};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assert.equal(process.argv.length, 3, 'Supply the provisioned Python executable');
  console.log(JSON.stringify(inventoryPythonRuntime(process.argv[2])));
}
