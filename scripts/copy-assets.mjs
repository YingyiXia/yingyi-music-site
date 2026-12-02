// Copies the browser-side engines (ffmpeg.wasm, Essentia.js) from node_modules into public/
// so they are served from our own origin. Runs on postinstall / predev / prebuild.
import { cpSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';

if (process.env.STATIC_EXPORT === '1') {
  console.log('Static export: skipping studio engines');
  process.exit(0);
}

const nm = path.join(process.cwd(), 'node_modules');
const pub = path.join(process.cwd(), 'public');
const copy = (from, to) => {
  if (!existsSync(from)) return console.warn('missing', from);
  mkdirSync(path.dirname(to), { recursive: true });
  cpSync(from, to);
};

const core = path.join(nm, '@ffmpeg/core/dist/esm');
for (const f of ['ffmpeg-core.js', 'ffmpeg-core.wasm']) copy(path.join(core, f), path.join(pub, 'ffmpeg', f));

const cls = path.join(nm, '@ffmpeg/ffmpeg/dist/esm');
if (existsSync(cls)) for (const f of readdirSync(cls)) if (f.endsWith('.js')) copy(path.join(cls, f), path.join(pub, 'ffmpeg', f));

const es = path.join(nm, 'essentia.js/dist');
for (const f of ['essentia-wasm.web.js', 'essentia-wasm.web.wasm', 'essentia.js-core.js']) copy(path.join(es, f), path.join(pub, 'essentia', f));
copy(path.join(process.cwd(), 'workers/analysis.worker.js'), path.join(pub, 'essentia', 'analysis.worker.js'));
console.log('assets copied');
