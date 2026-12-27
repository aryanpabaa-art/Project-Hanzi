// Static release with separate data packs for low-memory iPhones.
const fs = require('node:fs')
const path = require('node:path')
const {createHash} = require('node:crypto')
const {buildSync}=require('esbuild')
const dist = path.resolve(process.argv[2] || 'dist')
fs.mkdirSync(dist,{recursive:true})
const emit = (name, data) => fs.writeFileSync(path.join(dist, name), data)
const assets = fs.readdirSync('public').filter(f=>f!=='sw.js'&&!f.startsWith('.'))
for(const file of assets) fs.copyFileSync(path.join('public',file),path.join(dist,file))
const manifest = require('node:fs').readFileSync('public/manifest.webmanifest','utf8')
const app = JSON.parse(manifest)
Object.assign(app, {id:'./',scope:'./', start_url:'./',theme_color:'#f9f8f5'})
app.icons.forEach(i=>i.src='.'+i.src)
emit('manifest.webmanifest',JSON.stringify(app))
const css = fs.readFileSync('app/style.css','utf8').replaceAll("url('/","url('./")
const js = buildSync({
  entryPoints:['scripts/standalone.tsx'], bundle:true, minify:true, write:false,
  target:'safari16.4', define:{'process.env.NODE_ENV':'"production"'},
  alias:{jszip:process.env.JSZIP_BUILD||require.resolve('jszip/dist/jszip.min.js')},
  banner:{js:'globalThis.__hanziStatic=true;'}
}).outputFiles[0].text
const digest = createHash('sha256')
for(const file of assets) digest.update(fs.readFileSync(path.join(dist,file)))
digest.update(css).update(js)
const id=digest.digest('hex').slice(0,12)
const jsName='app.'+id+'.js',cssName='style.'+id+'.css'
emit(jsName,js)
emit(cssName,css)
emit('index.html',`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#f9f8f5">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Hanzi">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="mobile-web-app-capable" content="yes">
<link rel="manifest" href="./manifest.webmanifest">
<link rel="icon" href="./icon.svg"><link rel="apple-touch-icon" href="./icon-192.png">
<link rel="stylesheet" href="./${cssName}">
<title>Hanzi · Mandarin</title>
</head><body><div id="root"><div class="loading"><span class="seal">汉</span><h2>Opening Hanzi</h2><noscript>Enable JavaScript to study Mandarin.</noscript></div></div>
<script src="./${jsName}" defer></script></body></html>`)
const precache = ['index.html',jsName,cssName,...assets]
const worker=fs.readFileSync('scripts/portable-sw.js','utf8')
const version=createHash('sha256').update(id).update(worker).update(fs.readFileSync(path.join(dist,'index.html'))).digest('hex').slice(0,16)
emit('sw.js',worker.replace('__BUILD__',version).replace('self.__FILES',JSON.stringify(precache)))
console.log('Installable web app', version, precache.length,'files')
