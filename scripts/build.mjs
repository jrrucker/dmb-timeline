// Build the site into dist/.
//   npm run build   minified JS + CSS (dist/app.min.js, dist/styles.min.css) and dist/index.html
//   npm run dev     unminified build with source maps, rebuilds on change, serves dist/ on http://localhost:8080
import { build, context, transform } from 'esbuild';
import * as sass from 'sass';
import { readFile, writeFile, mkdir, rm, stat } from 'node:fs/promises';
import { watch } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, loadData } from './validate-data.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = (...p) => path.join(root, 'src', ...p);
const dist = (...p) => path.join(root, 'dist', ...p);
const args = new Set(process.argv.slice(2));
const dev = args.has('--dev');
const sourcemap = dev || args.has('--sourcemap');
const min = dev ? '' : '.min';

async function checkData({ fatal }) {
  let errors;
  try {
    errors = validate(await loadData(root));
  } catch (e) {
    errors = [`could not read data/timeline.json: ${e.message}`];
  }
  if (errors.length) {
    console.error(`\ndata/timeline.json has ${errors.length} problem(s):\n  ` + errors.join('\n  ') + '\n');
    if (fatal) process.exit(1);
  }
  return errors.length === 0;
}

async function writeHtml() {
  let html = await readFile(src('index.html'), 'utf8');
  html = html.replace('href="styles.css"', `href="styles${min}.css"`).replace('src="app.js"', `src="app${min}.js"`);
  if (!html.includes(`styles${min}.css`) || !html.includes(`app${min}.js`)) {
    throw new Error('src/index.html must reference styles.css and app.js');
  }
  await writeFile(dist('index.html'), html);
}

const jsOptions = {
  entryPoints: [src('app.ts')],
  bundle: true,
  format: 'iife',
  target: ['es2018'],
  minify: !dev,
  sourcemap,
  legalComments: 'none',
  outfile: dist(`app${min}.js`),
  logLevel: 'info',
};
// Compile src/styles.scss with Sass, then minify with esbuild (no minify in dev).
async function buildCss() {
  const { css, sourceMap } = sass.compile(src('styles.scss'), { sourceMap: sourcemap, style: 'expanded' });
  const out = await transform(css, {
    loader: 'css',
    minify: !dev,
    sourcemap: false,
    legalComments: 'none',
  });
  await writeFile(dist(`styles${min}.css`), out.code);
  if (sourcemap) await writeFile(dist(`styles${min}.css.map`), JSON.stringify(sourceMap));
}
async function report() {
  console.log('\nOutput:');
  for (const f of ['index.html', `app${min}.js`, `styles${min}.css`]) {
    const buf = await readFile(dist(f));
    console.log(`  dist/${f.padEnd(15)} ${String(buf.length).padStart(7)} B   ${String(gzipSync(buf).length).padStart(6)} B gzip`);
  }
}

await checkData({ fatal: !dev });
await rm(dist(), { recursive: true, force: true });
await mkdir(dist(), { recursive: true });

if (!dev) {
  await Promise.all([build(jsOptions), buildCss(), writeHtml()]);
  await report();
} else {
  const dataPlugin = { name: 'validate-data', setup(b) { b.onStart(async () => { await checkData({ fatal: false }); }); } };
  const jsCtx = await context({ ...jsOptions, plugins: [dataPlugin] });
  await writeHtml();
  await buildCss();
  await jsCtx.watch();
  watch(src(), { recursive: true }, (_, f) => {
    if (f && f.endsWith('.scss')) buildCss().then(() => console.log('styles rebuilt')).catch((e) => console.error(e.message));
  });
  watch(src('index.html'), () => writeHtml().then(() => console.log('index.html rebuilt')).catch((e) => console.error(e.message)));
  const { port } = await jsCtx.serve({ servedir: dist(), port: 8080 });
  console.log(`\nDev server: http://localhost:${port}/  (edit src/ or data/ and refresh)`);
}
