import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {syncBuiltinESMExports} from 'node:module';
const root = process.cwd() + path.sep;
function localFile(value) {
  if (value instanceof URL) value = fileURLToPath(value);
  if (Buffer.isBuffer(value)) value = value.toString();
  return typeof value === 'string' && path.resolve(value).startsWith(root) ? path.resolve(value) : null;
}
function removeSibling(value) {
  const file = localFile(value);
  if (!file) return;
  const sibling = path.join(path.dirname(file), '._' + path.basename(file));
  if (!fs.existsSync(sibling)) return;
  const fd = fs.openSync(sibling, 'r'), magic = Buffer.alloc(4);
  try { fs.readSync(fd, magic, 0, 4, 0); } finally { fs.closeSync(fd); }
  if (magic.toString('hex') === '00051607') fs.unlinkSync(sibling);
}
if (process.platform === 'darwin' && process.cwd().startsWith('/Volumes/')) {
  for (const [name, idx] of [['copyFileSync', 1], ['writeFileSync', 0], ['renameSync', 1]]) {
    const orig = fs[name];
    fs[name] = function(...args) { const r = orig.apply(this, args); removeSibling(args[idx]); return r; };
  }
  syncBuiltinESMExports();
}
