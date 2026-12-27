import React from 'react'
import { renderToString } from 'react-dom/server'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Workspace } from '../ui/App'
import { menu, Page } from '../ui/base'
import { Dictionary, tone, gloss, loadDictionary } from '../lib/dictionary'
import { fresh, merge, csv, validate, summary } from '../lib/store'
import { rate, DAY, recall } from '../lib/fsrs'
import { content, lessons, hname } from '../lib/course'
import { match } from '../lib/recognize'
import { unpack, apkg } from '../lib/anki'
const read = (k: string) => JSON.parse(gunzipSync(readFileSync('public/' + k + '.bin')).toString())
const rows = [...read('hsk').rows, ...read('lexicon')]
const db = new Dictionary(rows, read('characters')),
  course = content(db),
  decks = course.decks
test('syllabus is complete, exclusively assigned and versioned', () => {
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6, 7].map((n) => decks[hname(n)].length),
    [300, 200, 500, 1000, 1600, 1800, 5600]
  )
  assert.equal(new Set(course.path.flatMap((l) => l.set?.map((w) => w.id) || [])).size, 11000)
  assert.equal(decks['Kangxi radicals'].length, 214)
  assert.equal(decks['First 100 words'].length, 100)
  assert.equal(decks['Everyday Chinese'].length, 500)
  assert.equal(decks['Common characters'].length, 1000)
  assert.equal(new Set(decks['Common characters'].map((w) => w.s)).size, 1000)
  assert.ok(lessons.every((l) => db.words(l.words.join(' ')).length >= 2))
  console.log(
    'Records',
    rows.length,
    'lessons',
    course.path.length,
    'unique heads',
    new Set(rows.map((w) => w[0])).size
  )
  assert.deepEqual(
    lessons.flatMap((l) => l.words.filter((w) => !db.pick(w))),
    []
  )
  assert.deepEqual(
    decks['Kangxi radicals'].filter((w) => w.e.endsWith('Kangxi radical')),
    []
  )
})
test('English, marked and numbered pinyin, simplified and traditional lookup', () => {
  for (const q of ['hello', '你好', 'nǐ hǎo', 'ni3hao3', 'ni hao'])
    assert.ok(
      db
        .search(q)
        .slice(0, 10)
        .some((w) => w.s === '你好'),
      q
    )
  assert.equal(db.search('學習')[0].s, '学习')
  assert.equal(gloss(db.pick('水')!.e), 'water')
  assert.equal(gloss(db.pick('马')!.e), 'horse')
  assert.deepEqual(['mā', 'má', 'mǎ', 'mà', 'ma'].map(tone), [1, 2, 3, 4, 5])
})
test('FSRS 6 initial states, target retention, same day and long term updates', () => {
  assert.ok(Math.abs(recall(4, 4) - 0.9) < 1e-9)
  const reviews = [1, 2, 3, 4].map((g) => rate(undefined, g, 0))
  assert.deepEqual(
    reviews.map((w) => w.stability),
    [0.212, 1.2931, 2.3065, 8.2956]
  )
  assert.deepEqual(
    reviews.map((w) => w.due),
    [60000, 360000, 2 * DAY, 8 * DAY]
  )
  assert.ok(rate(reviews[2], 3, 60_000).stability >= reviews[2].stability)
  const pass = rate(reviews[2], 3, 4 * DAY),
    fail = rate(reviews[2], 1, 4 * DAY)
  assert.ok(pass.stability > reviews[2].stability && fail.stability < reviews[2].stability)
  assert.ok(rate(reviews[2], 3, 4 * DAY, 0.95).due < pass.due)
  assert.equal(fail.lapses, 1)
  assert.throws(() => rate(undefined, 0))
})
test('backup restore, duplicates, safe names, CSV quotes and analytics', () => {
  const data = csv('front,back,pinyin,t,tag\r\n你好,"hey, there",nǐ hǎo,你好,greeting')
  const a = merge(fresh(), 'Class::Day 1', data, db.byId)
  assert.equal(a.count, 1)
  assert.equal(a.state.custom[0].e, 'hey, there')
  assert.equal(merge(a.state, 'Class::Day 1', data, db.byId).count, 0)
  assert.throws(() => merge(a.state, '__proto__', data, db.byId))
  assert.throws(() => merge(a.state, 'hi', [{}], db.byId))
  assert.deepEqual(validate(JSON.parse(JSON.stringify(a.state))), a.state)
  assert.throws(() => validate({ version: 1, history: [] }))
  const s = fresh()
  assert.equal(summary(s).retention, null)
  s.cards.h0 = rate(undefined, 1, 0)
  assert.deepEqual(summary(s).due, ['h0'])
  assert.deepEqual(summary(s).weak, ['h0'])
})
test('browser data pack loader', async () => {
  ;(globalThis as any).__packs = Object.fromEntries(
    ['hsk', 'characters', 'lexicon', 'sql'].map((k) => [
      k,
      readFileSync('public/' + k + (k === 'sql' ? '.wasm' : '.bin')).toString('base64'),
    ])
  )
  assert.equal((await loadDictionary()).all.length, rows.length)
})
test('Anki package round trip includes text, traditional forms and tags', async () => {
  const input = db.words('你好 爱 水').map((w) => ({ ...w, tags: 'tag1 tag2' }))
  const bytes = await apkg(input, 'Hanzi::Test')
  const cards = await unpack(bytes)
  assert.equal(cards.length, 3)
  for (const [i, w] of input.entries())
    for (const k of ['s', 't', 'e', 'p', 'tags']) assert.equal(cards[i][k], w[k])
  await assert.rejects(unpack(new Uint8Array([1, 2, 3])))
})
test('all stroke paths have corresponding medians and shape matching works', () => {
  const ink = read('ink').data
  assert.equal(Object.keys(ink).length, 9574)
  for (const [k, g] of Object.entries<any>(ink)) {
    assert.equal(g.strokes.length, g.medians.length)
    assert.equal(db.meta[k][2], g.strokes.length)
  }
  const shape = ink.好.medians.map((l) => l.map(([x, y]) => [x, 900 - y]))
  assert.equal(match(shape, ink)[0], '好')
})
test('initial screen, all navigation destinations, study and lesson render with real data', () => {
  for (const page of [...menu, 'Study', 'Plan', 'Lesson'] as Page[]) {
    const html = renderToString(
      <Workspace db={db} initial={fresh()} first={page} params={{ queue: db.words('你好 好') }} />
    )
    assert.ok(html.length > 500, page)
    assert.doesNotMatch(html, /NaN|undefined/)
    if (page === 'Dashboard') assert.match(html, /The four tones/)
  }
})
test('example and native audio source coverage', () => {
  const native = JSON.parse(readFileSync('lib/recordings.json', 'utf8'))
  const ex = JSON.parse(readFileSync('lib/examples.json', 'utf8'))
  assert.equal(Object.keys(native).length, 40)
  assert.equal(Object.keys(ex).length, 3175)
  for (const [word, r] of Object.entries<any>(native)) {
    assert.equal(Buffer.from(r.mp3, 'base64').length, r.bytes)
    assert.ok(db.pick(word), word)
  }
  for (const [word, r] of Object.entries<any>(ex)) assert.ok(r.cn.includes(word) && r.py && r.en)
})
test('partial and complete search indices give the same results', () => {
  const d = new Dictionary(rows.slice(0, 300), {})
  d.build(53)
  assert.equal(d.cursor, 53)
  assert.equal(d.search('nihao')[0].s, '你好')
  assert.equal(d.indexed, true)
})
