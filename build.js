let esbuild;
try { esbuild = require('esbuild'); } catch (e) {
  esbuild = require('/home/claude/.npm-global/lib/node_modules/tsx/node_modules/esbuild/lib/main.js');
}
const fs = require('fs');
const path = require('path');

async function build() {
  const result = await esbuild.build({
    entryPoints: ['src/main.jsx'],
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'es2020',
    write: false,
    absWorkingDir: __dirname,
  });

  const bundleCode = result.outputFiles[0].text;

  const template = fs.readFileSync('index_template.html', 'utf8');
  const face = (fam, w, f) => `@font-face{font-family:${fam};font-weight:${w};font-style:normal;font-display:swap;src:url(data:font/woff;base64,${fs.readFileSync('src/fonts/' + f).toString('base64')}) format('woff')}`;
  const fontCss = [face('FF', 400, 'fira-400.woff'), face('FF', 600, 'fira-600.woff'), face('FF', 700, 'fira-700.woff'), face('FD', 900, 'fira-900i.woff')].join('\n');
  const finalHtml = template.replace('/*FONT_CSS*/', () => fontCss).replace('/*BUNDLE_JS*/', () => bundleCode);
  fs.writeFileSync('index.html', finalHtml);
  console.log('Built index.html —', finalHtml.length, 'bytes');
}

build().catch(e => { console.error(e); process.exit(1); });
