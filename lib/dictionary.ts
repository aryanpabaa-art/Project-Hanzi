export type Row = [string, string, string, string, number, string, number]
export type Entry = {
  id: string
  s: string
  t: string
  p: string
  e: string
  h: number
  pos: string
  f: number
  tags?: string
  example?: string
  source?: string
}
export type Meta = Record<string, [string, string, number, string, string, string[]]>
export type Ink = { strokes: string[]; medians: number[][][]; radStrokes?: number[] }
export type Graphics = Record<string, Ink>
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/u:|ü|[ǖǘǚǜ]/g, 'v')
    .normalize('NFD')
    .replace(/[\u0300-\u036f\s’'·1-5-]/g, '')
export const tone = (p: string) => {
  const c = p.toLowerCase().match(/[āēīōūǖáéíóúǘǎěǐǒǔǚàèìòùǜ1-5]/)?.[0]
  return c ? ['āēīōūǖ1', 'áéíóúǘ2', 'ǎěǐǒǔǚ3', 'àèìòùǜ4', '5'].findIndex((v) => v.includes(c)) + 1 : 5
}
export const gloss = (e: string) =>
  e
    .split(' • ')[0]
    .replace(/^\(bound form\) /, '')
    .replace(/^you \(informal,.*$/, 'you (informal)')
    .replace(/^\(third-person singular\).* he; him; his$/, 'he; him; his')
export const band = (n: number) => (n === 7 ? '7–9' : String(n))
export const script = (w: Entry, trad: boolean) => (trad ? w.t : w.s)
export const entry = (
  id: string,
  s: string,
  p: string,
  e: string,
  source = 'Practice',
  t = s
): Entry => ({ id, s, t, p, e, h: 0, pos: '', f: 0, source })
export async function pack(key: string) {
  const embedded = (globalThis as any).__packs?.[key]
  const data = embedded
    ? await fetch('data:application/octet-stream;base64,' + embedded)
    : await fetch('./' + key + '.bin')
  if (!data.ok || !data.body) throw Error('Could not load ' + key)
  return new Response(data.body.pipeThrough(new DecompressionStream('gzip'))).json()
}
let inkPromise: Promise<Graphics> | undefined
export function loadInk(): Promise<Graphics> {
  return (inkPromise ??= pack('ink')
    .then((r) => r.data)
    .catch((e) => {
      inkPromise = undefined
      throw e
    }))
}
export class Dictionary {
  all: Entry[] = []
  byId = new Map<string, Entry>()
  byWord = new Map<string, Entry[]>()
  index = new Map<string, number[]>()
  indexed = false
  cursor = 0
  constructor(rows: Row[], public meta: Meta) {
    rows.forEach(([s, t, p, e, h, pos, f], i) => {
      if (!s || !t || !e || !p) throw Error('Incomplete dictionary entry ' + i)
      const id = (h ? 'h' : 'd') + i,
        word = { id, s, t, p, e, h, pos, f }
      this.all.push(word)
      this.byId.set(id, word)
      for (const k of new Set([s, t])) {
        if (!this.byWord.has(k)) this.byWord.set(k, [])
        this.byWord.get(k)!.push(word)
      }
    })
  }
  pick = (s: string) => this.byWord.get(s)?.[0]
  words = (s: string) => s.split(' ').map(this.pick).filter(Boolean) as Entry[]
  build(limit = this.all.length) {
    if (this.indexed) return
    const add = (key: string, i: number) => {
      if (!this.index.has(key)) this.index.set(key, [])
      this.index.get(key)!.push(i)
    }
    const end = Math.min(this.all.length, this.cursor + limit)
    while (this.cursor < end) {
      const i = this.cursor++,
        w = this.all[i]
      add('p' + normalize(w.p).slice(0, 3), i)
      for (const c of new Set(w.s + w.t)) add('c' + c, i)
      for (const token of new Set(w.e.toLowerCase().match(/[a-z]{2,}/g) || []))
        add('e' + token.slice(0, 3), i)
    }
    this.indexed = this.cursor === this.all.length
  }
  search(query: string, limit = 55): Entry[] {
    const q = query.trim().toLowerCase(),
      k = normalize(q)
    if (!k) return []
    this.build()
    const keys = ['c' + Array.from(q)[0], 'p' + k.slice(0, 3), 'e' + q.split(/[^a-z]/)[0].slice(0, 3)]
    const found = new Set<number>()
    for (const key of keys) {
      const use = (v: number[]) => {
        for (const i of v) found.add(i)
      }
      if (key[0] === 'c' || key.length >= 4) use(this.index.get(key) || [])
      else if (key.length > 1) for (const [term, v] of this.index) if (term.startsWith(key)) use(v)
    }
    const best = new Map<string, [number, Entry]>()
    for (const i of found) {
      const w = this.all[i],
        p = normalize(w.p),
        e = w.e.toLowerCase()
      const points =
        w.s === q || w.t === q
          ? 0
          : p === k
          ? 1
          : gloss(e).split(/[;,!]/)[0] === q
          ? 2
          : w.s.startsWith(q) || w.t.startsWith(q)
          ? 3
          : e.startsWith(q) || e.startsWith('to ' + q)
          ? 4
          : p.startsWith(k)
          ? 5
          : w.s.includes(q) || w.t.includes(q)
          ? 6
          : e.includes(q)
          ? 7
          : 99
      if (points === 99) continue
      const score = points + (w.h ? w.h * 0.04 : 0.3) + Math.min(0.25, (w.f || 90000) / 360000)
      const sig = w.s + '|' + w.t + '|' + w.p.replace(/ /g, '') + '|' + gloss(e)
      if (!best.has(sig) || score < best.get(sig)![0]) best.set(sig, [score, w])
    }
    return [...best.values()]
      .sort((a, b) => a[0] - b[0])
      .slice(0, limit)
      .map((v) => v[1])
  }
}
export async function loadDictionary() {
  const [hsk, extra, meta] = await Promise.all(['hsk', 'lexicon', 'characters'].map(pack))
  return new Dictionary([...hsk.rows, ...extra], meta)
}
