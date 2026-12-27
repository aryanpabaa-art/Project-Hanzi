import JSZip from 'jszip'
import schema from './schema'
import init from './sql'
import { Decompress } from './zstd'
import { Entry } from './dictionary'
const max = 64000000
async function sqlite() {
  const embedded = (globalThis as any).__packs?.sql
  const bytes = embedded
    ? Uint8Array.from(atob(embedded), (c: string) => c.charCodeAt(0))
    : new Uint8Array(await (await fetch('./sql.wasm')).arrayBuffer())
  return init({ wasmBinary: bytes })
}
function plain(s: string) {
  return s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>|\[sound:[^\]]*\]/gi, '')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&')
    .replaceAll('&nbsp;', ' ')
    .trim()
}
const html = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('\n', '<br>')
export async function unpack(bytes: ArrayBuffer | Uint8Array) {
  if (bytes.byteLength > max) throw Error('Use a smaller Anki package (under 64 MB).')
  const z = await JSZip.loadAsync(bytes)
  const file = z.file('collection.anki21b') || z.file('collection.anki21') || z.file('collection.anki2')
  if (!file || (file as any)._data.uncompressedSize > max)
    throw Error('Invalid or oversized Anki collection')
  let data = await file.async('uint8array')
  if (file.name.endsWith('21b')) {
    const pieces: Uint8Array[] = []
    let size = 0
    const stream = new Decompress((chunk: Uint8Array) => {
      size += chunk.length
      if (size > max) throw Error('Collection too large')
      pieces.push(chunk.slice())
    })
    stream.push(data, true)
    data = new Uint8Array(size)
    let off = 0
    for (const p of pieces) {
      data.set(p, off)
      off += p.length
    }
  }
  const SQL = await sqlite(),
    db = new SQL.Database(data)
  try {
    db.run('PRAGMA trusted_schema=OFF; PRAGMA query_only=ON;')
    const fields: Record<string, string[]> = {}
    try {
      const models = JSON.parse(db.exec('SELECT models FROM col')[0].values[0][0])
      for (const [id, m] of Object.entries<any>(models))
        fields[id] = m.flds.map((f: any) => f.name.toLowerCase())
    } catch {}
    if (!Object.keys(fields).length) {
      const rows = db.exec('SELECT ntid,ord,name FROM fields ORDER BY ord')[0]?.values || []
      for (const [id, ord, name] of rows) (fields[id] ??= [])[ord] = name.toLowerCase()
    }
    const rows = db.exec('SELECT mid,flds,tags FROM notes LIMIT 30001')[0]?.values || []
    if (rows.length > 30000) throw Error('Split into decks of up to 30,000 cards.')
    return rows
      .map(([id, raw, tags]: any[]) => {
        const values = String(raw).split('\x1f').map(plain),
          f = fields[id] || []
        const get = (re: RegExp, fallback = -1) => {
          const i = f.findIndex((k) => re.test(k))
          return values[i < 0 ? fallback : i] || ''
        }
        return {
          s: get(/^(front|simplified|hanzi|expression|chinese)$/, 0),
          e: get(/^(back|meaning|english|definition|translation)$/, 1),
          t: get(/^traditional$/),
          p: get(/^(pinyin|reading)$/),
          tags: tags.trim(),
          example: get(/^(example|sentence)$/),
        }
      })
      .filter((w: any) => w.s && w.e)
  } finally {
    db.close()
  }
}
export async function apkg(words: Entry[], name: string) {
  if (!words.length) throw Error('Choose a deck with cards.')
  const SQL = await sqlite(),
    db = new SQL.Database()
  try {
    db.run(schema)
    const now = Date.now(),
      mod = Math.floor(now / 1000),
      did = now,
      mid = 1432721610123
    const model = {
      id: mid,
      name: 'Project Hanzi',
      type: 0,
      mod,
      usn: 0,
      sortf: 0,
      did,
      latexPre: '',
      latexPost: '',
      latexsvg: false,
      tags: [],
      vers: [],
      req: [[0, 'any', [0]]],
      css: '.card{text-align:center;font:24px sans-serif}.hanzi{font:54px serif}',
      flds: ['Hanzi', 'English', 'Pinyin', 'Traditional', 'Example'].map((name, ord) => ({
        name,
        ord,
        sticky: false,
        rtl: false,
        font: 'Arial',
        size: 24,
        media: [],
      })),
      tmpls: [
        {
          name: 'Recall',
          ord: 0,
          qfmt: '<div class="hanzi">{{Hanzi}}</div>',
          afmt: '{{FrontSide}}<hr id="answer">{{Pinyin}}<br>{{English}}<p>{{Traditional}}</p>{{Example}}',
          bqfmt: '',
          bafmt: '',
          did: null,
        },
      ],
    }
    const decks = JSON.parse(db.exec('SELECT decks FROM col')[0].values[0][0])
    decks[did] = {
      ...decks[1],
      id: did,
      name,
      mod,
      desc: 'Project Hanzi · Includes CC-CEDICT data (https://cc-cedict.org), CC BY-SA 4.0. HSK data from chinese-typing-practice.com/data/ CC BY 4.0.',
    }
    db.run('UPDATE col SET models=?, decks=?, mod=?, scm=?', [
      JSON.stringify({ [mid]: model }),
      JSON.stringify(decks),
      now,
      now,
    ])
    db.run('BEGIN')
    const note = db.prepare('INSERT INTO notes VALUES(?,?,?,?,?,?,?,?,?,?,?)'),
      card = db.prepare('INSERT INTO cards VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    const checks = await Promise.all(
      words.map(async (w) =>
        new DataView(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(w.s))).getUint32(0)
      )
    )
    words.forEach((w, i) => {
      const id = now + i,
        fs = [w.s, w.e, w.p, w.t, w.example || ''].map(html).join('\x1f')
      note.run([
        id,
        crypto.randomUUID().slice(0, 12),
        mid,
        mod,
        -1,
        ' ' + (w.tags || '') + ' ',
        fs,
        w.s,
        checks[i],
        0,
        '',
      ])
      card.run([id, id, did, 0, mod, -1, 0, 0, i + 1, 0, 0, 0, 0, 0, 0, 0, 0, ''])
    })
    note.free()
    card.free()
    db.run('COMMIT')
    return await new JSZip()
      .file('collection.anki2', db.export())
      .file('media', '{}')
      .generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
  } finally {
    db.close()
  }
}
