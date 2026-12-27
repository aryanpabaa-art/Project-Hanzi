// Rebuild only generated files. Never delete other files in docs.
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const {execFileSync} = require('node:child_process')
const stage = fs.mkdtempSync(path.join(os.tmpdir(),'hanzi-pages-'))
try {
  execFileSync(process.execPath,['scripts/installable.cjs',stage],{stdio:'inherit'})
  const fresh=fs.readdirSync(stage)
  fs.mkdirSync('docs',{recursive:true})
  const stale=fs.readdirSync('docs').filter(f=>!fresh.includes(f)&&f!=='.nojekyll')
  if(stale.some(f=>!/^(app\.[0-9a-f]{12}\.js|style\.[0-9a-f]{12}\.css)$/.test(f))) {
    throw Error('Unexpected files in docs. Review them before deploying.')
  }
  for(const f of fresh) fs.copyFileSync(path.join(stage,f),path.join('docs',f))
  fs.writeFileSync('docs/.nojekyll','')
  for(const f of stale) fs.unlinkSync(path.join('docs',f))
} finally { fs.rmSync(stage,{recursive:true,force:true}) }
