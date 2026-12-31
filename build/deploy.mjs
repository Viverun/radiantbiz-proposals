// Prints the files for a Vercel deployment made through the API, without sending the whole site by hand:
// get.mjs takes site/ from one commit of this repository while it is public, and stops the build if one byte differs.
// For a private repository, deploy the folder itself instead: cd site && vercel deploy --prod
import {execSync} from 'node:child_process'; import {createHash} from 'node:crypto'; import {readFileSync} from 'node:fs';
const sh = c => execSync(c, {encoding: 'utf8', cwd: import.meta.dirname + '/..'}).trim(), sha = sh('git rev-parse HEAD'), files = sh('git ls-files site').split('\n').map(f => f.slice(5)).filter(f => f !== 'vercel.json').sort();
const h = createHash('sha256'); for (const f of files) h.update(execSync(`git show HEAD:site/${f}`, {cwd: import.meta.dirname + '/..'}));
console.log(`import {createHash} from 'node:crypto';
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
const at = 'https://raw.githubusercontent.com/Viverun/radiantbiz-proposals/${sha}/site/', h = createHash('sha256'), got = [];
for (const f of '${files.join(' ')}'.split(' ')) { const r = await fetch(at + f); if (!r.ok) throw Error(f + ' ' + r.status); const b = Buffer.from(await r.arrayBuffer()); h.update(b); got.push([f, b]); }
if (h.digest('hex') !== '${h.digest('hex')}') throw Error('The files differ from the commit');
for (const [f, b] of got) { mkdirSync(dirname(f), {recursive: true}); writeFileSync(f, b); }
`);
