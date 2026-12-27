const fs = require('fs'),
  build = require('esbuild')
const asset = (key) => fs.readFileSync('public/' + key).toString('base64')
const js = build.buildSync({
  entryPoints: ['scripts/standalone.tsx'],
  bundle: true,
  write: false,
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
  alias: { jszip: process.env.JSZIP_BUILD || require.resolve('jszip/dist/jszip.min.js') },
}).outputFiles[0].text
const css =
  ':root{--scene:url("data:image/jpeg;base64,' +
  asset('landscape.jpg') +
  '");--tiles:url("data:image/jpeg;base64,' +
  asset('practice.jpg') +
  '")}' +
  fs
    .readFileSync('app/style.css', 'utf8')
    .replace(/url\(['"]?\/(landscape|practice)\.jpg['"]?\)/g, (_, k) =>
      k === 'practice' ? 'var(--tiles)' : 'var(--scene)'
    )
const data = Object.fromEntries(
  ['hsk', 'characters', 'ink', 'lexicon'].map((key) => [key, asset(key + '.bin')])
)
data.sql = asset('sql.wasm')
const notices = fs.readFileSync('public/notices.txt', 'utf8')
const out = process.argv[2] || 'Hanzi.html'
const code =
  'globalThis.__packs=' +
  JSON.stringify(data) +
  ';globalThis.__licenses=' +
  JSON.stringify(notices) +
  ';\n' +
  js
fs.writeFileSync(
  out,
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Project Hanzi · Mandarin</title><style>' +
    css +
    '</style><body><div id="root">Opening Project Hanzi… Enable JavaScript and open this file in a modern browser.</div><script>' +
    code.replace(/<\/script/gi, '<\\/script') +
    '</script></body></html>'
)
console.log('Built ' + out)
