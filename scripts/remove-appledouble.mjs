import {readdirSync,lstatSync,openSync,readSync,closeSync,unlinkSync,existsSync} from 'node:fs';
import path from 'node:path';
const dirs = ['app','components','i18n','lib','public','scripts','.next','.open-next'];
let count = 0;
function walk(dir) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const file = path.join(dir, name);
    const st = lstatSync(file);
    if (st.isSymbolicLink()) continue;
    if (name.startsWith('._') && st.isFile()) {
      const fd = openSync(file, 'r');
      const magic = Buffer.alloc(4);
      try { readSync(fd, magic, 0, 4, 0); } finally { closeSync(fd); }
      if (magic.toString('hex') === '00051607') { unlinkSync(file); count++; }
    } else if (st.isDirectory()) {
      walk(file);
    }
  }
}
for (const d of dirs) walk(d);
if (count > 0) console.log(`Removed ${count} AppleDouble metadata files.`);
