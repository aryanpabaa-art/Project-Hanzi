const fs = require('fs')
const build = fs.readFileSync('.next/BUILD_ID', 'utf8').trim()
const assets = [
  '/',
  ...fs
    .readdirSync('public')
    .filter((f) => f !== 'sw.js')
    .map((f) => '/' + f),
]
for (const f of fs.readdirSync('.next/static', { recursive: true })) {
  if (/\.(js|css|woff2?|ttf)$/.test(f)) assets.push('/_next/static/' + f.replaceAll('\\', '/'))
}
fs.writeFileSync(
  'public/sw.js',
  fs
    .readFileSync('scripts/sw.js', 'utf8')
    .replace('BUILD_ID', build)
    .replace('self.__HANZI_ASSETS', JSON.stringify(assets))
)
