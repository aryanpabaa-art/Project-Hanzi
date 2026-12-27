const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const os = require('node:os')
const {execFileSync} = require('node:child_process')
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hanzi-install-test-'))
const read = name => fs.readFileSync(path.join(dir,name),'utf8')
const root = 'https://example.test/hanzi/'
async function test(){
  execFileSync(process.execPath,['scripts/installable.cjs',dir])
  const manifest = JSON.parse(read('manifest.webmanifest'))
  assert.equal(manifest.display,'standalone')
  assert.equal(manifest.start_url,'./')
  assert.equal(manifest.scope,'./')
  assert.match(read('index.html'), /apple-touch-icon/)
  const handlers = {}, records = new Map()
  let online = true, redirect = false
  const self = {
    registration:{scope:root}, addEventListener:(name,handler)=>handlers[name]=handler,
    skipWaiting:async()=>{}, clients:{claim:async()=>{}}
  }
  const cache = {put:async(k,v)=>records.set(k,v), match:async k=>records.get(k)}
  const caches = {open:async()=>cache, keys:async()=>[]}
  const fetch = async url=>{
    if(!online)throw Error('No network')
    assert.ok(url.startsWith(root))
    const file = url.substring(root.length)
    assert.ok(fs.statSync(path.join(dir,file)).size > 0,file)
    return {ok:true,redirected:redirect,headers:new Headers(),file}
  }
  vm.runInNewContext(read('sw.js'),{URL,self,caches,fetch})
  const wait = name => new Promise((resolve,reject)=>handlers[name]({waitUntil:p=>p.then(resolve,reject)}))
  redirect = true
  await assert.rejects(wait('install'),/download failed/)
  assert.equal(records.size,0)
  redirect = false
  await wait('install')
  await wait('activate')
  online = false
  function load(url, mode='cors',method='GET'){
    let result
    handlers.fetch({request:{url,method,mode},respondWith:p=>result=p})
    return result
  }
  assert.equal((await load(root+'?open=1','navigate')).file,'index.html')
  for(const file of fs.readdirSync(dir).filter(f=>f!=='sw.js')){
    assert.equal((await load(root+file)).file,file)
  }
  assert.equal(load(root+'api/backup'),undefined)
  assert.equal(load('https://example.test/another/index.html'),undefined)
  assert.equal(load(root+'lexicon.bin','cors','POST'),undefined)
  console.log('PASS · iPhone manifest, offline launch, all study packs and redirect protection')
}
test().finally(()=>fs.rmSync(dir,{recursive:true,force:true})).catch(e=>{console.error(e);process.exitCode=1})
