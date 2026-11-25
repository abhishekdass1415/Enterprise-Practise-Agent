import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
// One trusted publisher per unique message name. Readers watch only the final name.
export function publishJson(file, value) {
  if (fs.existsSync(file)) throw new Error('Message already published; no overwrite or replay');
  const temporary = file + '.' + randomUUID() + '.tmp';
  const fd = fs.openSync(temporary, 'wx');
  try { fs.writeFileSync(fd, JSON.stringify(value)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
  if (fs.existsSync(file)) throw new Error('Message appeared during publication; inspect instead of overwriting');
  fs.renameSync(temporary, file);
}
