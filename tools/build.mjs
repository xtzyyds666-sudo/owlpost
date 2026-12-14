import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const read = (p) => fs.readFileSync(p, 'utf8');
const modules = [
  'boot',
  'sky',
  'scene',
  'buildings',
  'grounds',
  'magic',
  'render',
  'characters',
  'britain',
  'software',
  'records',
  'stories',
  'ai',
  'gallery',
  'play',
  'mobile',
];
const app = modules.map((f) => '\n/* ─── ' + f + '.js ─── */\n' + read('src/' + f + '.js')+(['sky','scene','buildings','britain'].includes(f)?'\nawait new Promise(r=>setTimeout(r,0));':'')).join('\n');
const output =
  read('src/page.html')
    .replace('</style>', () => read('src/mobile.css') + '\n</style>')
    .replace('<!--OWL-->', () => read('src/dossier.html')) +
  '\n<script type="module">\n' +
  app +
  '\n</script>\n<!--\n' +
  read('vendor/THREE-LICENSE') +
  '-->\n<script id="three-local" type="text/plain">' +
  read('vendor/three-r169.mjs').replace(/<\/script/gi, '<\\/script') +
  '</script>\n</body></html>';
if (!output.includes('id="enroll"') || !output.includes('async function getEngine'))
  throw Error('不完整的入口文件');
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', output);
for (const file of ['manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'])
  fs.copyFileSync('src/' + file, 'dist/' + file);
const hash = createHash('sha256').update(output);
for (const f of ['manifest.json', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'sw.js'])
  hash.update(fs.readFileSync('src/' + f));
fs.writeFileSync('dist/sw.js', read('src/sw.js').replace('@revision@', hash.digest('hex').slice(0, 14)));
console.log('构建完成 · dist/index.html', Buffer.byteLength(output), 'bytes');
