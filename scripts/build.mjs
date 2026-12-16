import * as esbuild from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');

const jsResult = await esbuild.build({
  entryPoints: [path.join(root, 'src/js/main.js')],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  write: false,
});

const cssResult = await esbuild.build({
  entryPoints: [path.join(root, 'src/css/main.css')],
  bundle: true,
  write: false,
  loader: { '.css': 'css' },
});

const jsCode =
  jsResult.outputFiles.find((file) => file.path.endsWith('.js'))?.text ??
  jsResult.outputFiles[0]?.text ??
  '';
const cssCode =
  cssResult.outputFiles.find((file) => file.path.endsWith('.css'))?.text ??
  cssResult.outputFiles[0]?.text ??
  '';

if (!jsCode) {
  throw new Error('Build failed: JS bundle is empty.');
}
if (!cssCode) {
  throw new Error('Build failed: CSS bundle is empty.');
}

let html = readFileSync(path.join(root, 'index.html'), 'utf8');

const cssLinkPattern = /[ \t]*<link\s+rel="stylesheet"\s+href="\.\/src\/css\/main\.css"\s*>\s*/i;
const jsScriptPattern =
  /[ \t]*<script\s+type="module"\s+src="\.\/src\/js\/main\.js"\s*><\/script>\s*/i;

if (!cssLinkPattern.test(html)) {
  throw new Error('Build failed: CSS link tag not found in index.html.');
}
if (!jsScriptPattern.test(html)) {
  throw new Error('Build failed: module script tag not found in index.html.');
}

html = html.replace(cssLinkPattern, () => `  <style>\n${cssCode}  </style>\n`);
html = html.replace(jsScriptPattern, () => `  <script>\n${jsCode}  </script>\n`);

writeFileSync(path.join(root, 'app.html'), html, 'utf8');
console.log('Built app.html');
