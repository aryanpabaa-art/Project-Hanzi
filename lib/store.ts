import { Entry, entry, normalize } from './dictionary'
import { Memory, DAY } from './fsrs'
export type Skill = 'Reading' | 'Writing' | 'Listening' | 'Speaking' | 'Grammar'
export type Event = {
  time: number
  skill: Skill
  ok: number
  n: number
  id?: string
  review?: boolean
  first?: boolean
}
export type Profile = {
  name: string
  start: number
  minutes: number
  goal: string
  method: string
  trad: boolean
  dark: boolean
  motion: boolean
  speed: number
  retention: number
  setup: boolean
}
export type State = {
  version: 1
  profile: Profile
  history: Event[]
  cards: Record<string, Memory>
  custom: Entry[]
  lists: Record<string, string[]>
  passed: string[]
  seconds: Record<string, number>
  conversation: { role: string; content: string }[]
}
export const fresh = (): State => ({
  version: 1,
  profile: {
    name: '',
    start: 0,
    minutes: 15,
    goal: 'Everyday conversation',
    method: 'Balanced',
    trad: false,
    dark: false,
    motion: true,
    speed: 0.85,
    retention: 0.9,
    setup: false,
  },
  history: [],
  cards: {},
  custom: [],
  lists: { 'My words': [] },
  passed: [],
  seconds: {},
  conversation: [],
})
export function dateKey(t = Date.now()) {
  const d = new Date(t)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function offset(days: number) {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() + days)
  return d.getTime()
}
export function ratio(h: Event[]) {
  const n = h.reduce((x, y) => x + y.n, 0)
  return n ? Math.round((100 * h.reduce((x, y) => x + y.ok, 0)) / n) : null
}
export function summary(s: State, t = Date.now()) {
  const history = s.history,
    dates = new Map<string, number>()
  for (const e of history) {
    const k = dateKey(e.time)
    dates.set(k, (dates.get(k) || 0) + 1)
  }
  let streak = 0,
    skip = dates.has(dateKey()) ? 0 : 1
  while (dates.has(dateKey(offset(-streak - skip)))) streak++
  const today = history.filter((e) => dateKey(e.time) === dateKey(t))
  const ids = Object.keys(s.cards).sort((a, b) => s.cards[a].due - s.cards[b].due)
  return {
    streak,
    dates,
    today,
    ids,
    due: ids.filter((k) => s.cards[k].due <= t),
    weak: ids.filter(
      (k) =>
        s.cards[k].grade <= 2 ||
        s.cards[k].difficulty > 8 ||
        (s.cards[k].lapses >= 2 && s.cards[k].stability < 14)
    ),
    learned: ids.filter((k) => s.cards[k].grade >= 3),
    mastered: ids.filter((k) => s.cards[k].stability >= 14 && s.cards[k].grade >= 3),
    retention: ratio(history.filter((e) => e.review && !e.first)),
    minutes: Math.floor((s.seconds[dateKey()] || 0) / 60),
    total: Object.values(s.seconds).reduce((v, n) => v + n, 0),
  }
}
export const validName = (v: string) =>
  !!v.trim() &&
  v.length <= 90 &&
  v
    .trim()
    .split('::')
    .every((k) => k.trim() && !(k in Object.prototype))
export function validate(x: any): State {
  const object = (a: any) => !!a && typeof a === 'object' && !Array.isArray(a)
  const strings = (a: any) => Array.isArray(a) && a.every((v) => typeof v === 'string')
  const nums = (o: any, names: string) =>
    object(o) && names.split(' ').every((k) => Number.isFinite(o[k]) && o[k] >= 0)
  if (
    !object(x) ||
    x.version !== 1 ||
    !nums(x.profile, 'minutes speed retention start') ||
    x.profile.retention < 0.7 ||
    x.profile.retention > 0.99 ||
    x.profile.minutes < 1 ||
    x.profile.start > 9 ||
    !['goal', 'name', 'method'].every((k) => typeof x.profile[k] === 'string') ||
    !strings(x.passed) ||
    !object(x.seconds) ||
    !Object.values(x.seconds).every(Number.isFinite) ||
    !object(x.cards) ||
    !Object.values(x.cards).every((c) => nums(c, 'due last reps lapses stability difficulty grade')) ||
    !object(x.lists) ||
    !Array.isArray(x.lists['My words']) ||
    !Object.keys(x.lists).every((k) => validName(k) && strings(x.lists[k])) ||
    !Array.isArray(x.custom) ||
    !x.custom.every(
      (w: any) =>
        w &&
        ['s', 't', 'e', 'p', 'id'].every((k) => typeof w[k] === 'string') &&
        w.id.startsWith('u') &&
        (!w.tags || typeof w.tags === 'string') &&
        (!w.example || typeof w.example === 'string')
    ) ||
    !Array.isArray(x.history) ||
    !x.history.every((e: any) => nums(e, 'time ok n') && e.ok <= e.n && typeof e.skill === 'string') ||
    !Array.isArray(x.conversation) ||
    !x.conversation.every(
      (e: any) => e && typeof e.content === 'string' && ['assistant', 'user'].includes(e.role)
    )
  )
    throw Error('Invalid backup. No changes made.')
  return x
}
const dbName = 'project-hanzi-v1'
let conn: Promise<IDBDatabase> | undefined
async function transaction(save?: State): Promise<State | undefined> {
  const db = await (conn ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(dbName, 1)
    req.onupgradeneeded = () => req.result.createObjectStore('app')
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }))
  return new Promise((resolve, reject) => {
    const tx = db.transaction('app', save ? 'readwrite' : 'readonly'),
      store = tx.objectStore('app')
    const req = save ? store.put(save, 'state') : store.get('state')
    tx.oncomplete = () => resolve(save ? undefined : req.result)
    tx.onabort = tx.onerror = () => reject(tx.error)
  })
}
let fallback = false
export async function read(): Promise<State> {
  let data
  try {
    data = await transaction()
  } catch {
    fallback = true
    let raw = 'null'
    try {
      raw = localStorage.getItem(dbName) || 'null'
    } catch {
      return fresh()
    }
    data = JSON.parse(raw)
  }
  return data ? validate(data) : fresh()
}
export async function persist(s: State) {
  if (fallback) localStorage.setItem(dbName, JSON.stringify(s))
  else await transaction(s)
}
export function csv(text: string) {
  const rows: string[][] = []
  let row: string[] = [],
    cell = '',
    quote = false
  for (let i = 0; i <= text.length; i++) {
    const c = text[i] ?? '\n'
    if (c === '"') {
      if (quote && text[i + 1] === '"') {
        cell += '"'
        i++
      } else quote = !quote
    } else if (!quote && (c === ',' || c === '\t' || c === '\n')) {
      row.push(cell.trim())
      cell = ''
      if (c === '\n') {
        if (row.some(Boolean)) rows.push(row)
        row = []
      }
    } else if (c !== '\r') cell += c
  }
  if (quote) throw Error('Unclosed quotation mark')
  const header = rows[0]?.map((k) => k.toLowerCase())
  if (header && ['s', 'front', 'simplified', 'hanzi'].includes(header[0])) rows.shift()
  return rows.map(([s, e, p, t, tags, example]) => ({ s, e, p, t, tags, example }))
}
export function merge(s: State, list: string, items: any[], catalog: Map<string, Entry>) {
  if (!validName(list) || !Array.isArray(items) || items.length > 30000 || !items.length)
    throw Error('Choose a deck and 1–30,000 valid cards.')
  const sig = (w: Entry) => w.s + '|' + normalize(w.p) + '|' + w.e.trim().toLowerCase()
  const index = new Map([...catalog.values(), ...s.custom].map((w) => [sig(w), w]))
  const custom = s.custom.slice(),
    ids = new Set(s.lists[list] || []),
    initial = ids.size
  for (const item of items) {
    const [a, b, p, t, tags, example] = [
      item?.s ?? item?.front,
      item?.e ?? item?.back,
      item?.p ?? item?.pinyin ?? '',
      item?.t ?? '',
      item?.tags ?? '',
      item?.example ?? '',
    ]
    if (
      ![a, b, p, t, tags, example].every((v) => typeof v === 'string' && v.length < 10000) ||
      !a.trim() ||
      !b.trim()
    )
      throw Error('Each card needs text on both sides.')
    const newItem = {
      ...entry(
        'u' + crypto.randomUUID(),
        a.trim(),
        p.trim(),
        b.trim(),
        'Personal',
        t.trim() || a.trim()
      ),
      tags,
      example,
    }
    const w = index.get(sig(newItem)) || newItem
    if (w === newItem) {
      index.set(sig(w), w)
      custom.push(w)
    }
    ids.add(w.id)
  }
  return { state: { ...s, custom, lists: { ...s.lists, [list]: [...ids] } }, count: ids.size - initial }
}
