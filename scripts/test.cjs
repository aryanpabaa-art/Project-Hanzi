const fs = require('node:fs'),
  { buildSync } = require('esbuild'),
  { spawnSync } = require('node:child_process')
buildSync({
  entryPoints: ['tests/engine.tsx'],
  bundle: true,
  platform: 'node',
  external: ['react', 'react-dom/server', 'jszip'],
  outfile: 'tests/.engine.cjs',
})
try {
  const r = spawnSync(process.execPath, ['--test', 'tests/.engine.cjs'], { stdio: 'inherit' })
  process.exitCode = r.status ?? 1
} finally {
  fs.rmSync('tests/.engine.cjs', { force: true })
}
