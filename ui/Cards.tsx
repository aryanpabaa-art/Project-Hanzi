import React, { useState, useMemo, useEffect } from 'react'
import { I, Modal, Row, Section, Sound, useApp, download, Save } from './base'
import { Entry, gloss, tone } from '../lib/dictionary'
import { examples, tones } from '../lib/course'
import { rate, interval } from '../lib/fsrs'
import { csv, merge, validName } from '../lib/store'
import { apkg, unpack } from '../lib/anki'
import { Sketch } from './Labs'
const modes = [
  'Chinese → English',
  'English → Chinese',
  'Audio → meaning',
  'Audio → Chinese',
  'Chinese → pinyin',
  'Pinyin → Chinese',
  'Handwriting recall',
  'Sentence completion',
  'Tone identification',
]
export function Cards() {
  const { course, s, set, db, arg, stats, study, byId, toast, go } = useApp()
  const [deck, select] = useState(arg.deck || ''),
    [mode, change] = useState(0),
    [modal, edit] = useState(''),
    [q, query] = useState(''),
    [limit, more] = useState(40),
    [busy, wait] = useState(false)
  const [target, dest] = useState(s.lists[deck] ? deck : 'My words')
  const resolve = (ids: string[]) => ids.map(byId).filter(Boolean) as Entry[]
  const lists = Object.fromEntries(Object.entries(s.lists).map(([key, ids]) => [key, resolve(ids)]))
  for (const key of Object.keys(lists)) {
    const fields = key.split('::')
    for (let i = 1; i < fields.length; i++) {
      const parent = fields.slice(0, i).join('::')
      if (!course.decks[parent])
        lists[parent] = Array.from(new Set([...(lists[parent] || []), ...resolve(s.lists[key])]))
    }
  }
  const sets: Record<string, Entry[]> = {
    ...course.decks,
    ...lists,
    'Due now': resolve(stats.due),
    Difficult: resolve(stats.weak),
  }
  const cards = sets[deck] || []
  const matches = cards.filter((w) =>
    (w.s + w.t + w.p + w.e + (w.tags || '')).toLowerCase().includes(q.toLowerCase())
  )
  const due = matches.filter((w) => s.cards[w.id]?.due <= Date.now()),
    unseen = matches.filter((w) => !s.cards[w.id])
  const queue =
    deck === 'Difficult'
      ? matches.slice(0, 20)
      : [...due, ...unseen.slice(0, Math.min(15, Math.ceil(s.profile.minutes / 3)))]
  function choose(name: string) {
    select(name)
    query('')
    more(40)
    dest(s.lists[name] ? name : 'My words')
    window.scrollTo(0, 0)
  }
  const insert = (items: any[]) => {
    const r = merge(s, target, items, db.byId)
    set((v) => ({ ...r.state, seconds: v.seconds }))
    edit('')
    select(target)
    query('')
    toast(r.count + ' cards added · ' + (items.length - r.count) + ' duplicates skipped')
  }
  async function load(file: File) {
    wait(true)
    try {
      if (file.size > 64000000) throw Error('File too large')
      if (/\.apkg$/i.test(file.name)) insert(await unpack(await file.arrayBuffer()))
      else if (/\.json$/i.test(file.name)) {
        const data = JSON.parse(await file.text())
        insert(Array.isArray(data) ? data : data.cards)
      } else insert(csv(await file.text()))
    } catch (e) {
      toast(String(e))
    } finally {
      wait(false)
    }
  }
  const save = async () => {
    wait(true)
    try {
      const out = await apkg(matches, deck)
      download('hanzi.apkg', new Uint8Array(out), 'application/octet-stream')
    } catch (e) {
      toast(String(e))
    } finally {
      wait(false)
    }
  }
  const collection = (keys: string[]) => (
    <div className="deckgrid">
      {keys.map((k) => (
        <button key={k} className="panel deck" onClick={() => choose(k)}>
          <span className="square">
            <I n={s.lists[k] ? 'FolderOpen' : 'Layers'} />
          </span>
          <div>
            <b>{k}</b>
            <p>{sets[k].length.toLocaleString()} cards</p>
          </div>
          <I n="ChevronRight" z={16} />
        </button>
      ))}
    </div>
  )
  return (
    <>
      <div className="actions start space">
        {deck && (
          <button className="outline" onClick={() => choose('')}>
            <I n="ArrowLeft" />
            Decks
          </button>
        )}
        <button className="btn" onClick={() => edit('New card')}>
          <I n="Plus" />
          New card
        </button>
        <button className="outline" onClick={() => edit('New deck')}>
          New deck
        </button>
        <button className="outline" onClick={() => edit('Import')}>
          <I n="Upload" />
          Import
        </button>
      </div>
      {!deck ? (
        <>
          <Section title="My library" />
          {collection(['Due now', 'Difficult', ...Object.keys(lists)])}
          <Section title="Starter decks" />
          {collection(Object.keys(course.decks).filter((k) => !k.startsWith('HSK')))}
          <Section title="HSK 3.0" sub="2025 outline · 11,000 syllabus records" />
          {collection(Object.keys(course.decks).filter((k) => k.startsWith('HSK')))}
        </>
      ) : (
        <div className="panel">
          <Section
            title={deck}
            sub={matches.length + ' cards · ' + due.length + ' due · ' + unseen.length + ' new'}
          />
          <div className="actions start">
            <select aria-label="Study mode" value={mode} onChange={(e) => change(+e.target.value)}>
              {modes.map((m, i) => (
                <option value={i} key={m}>
                  {m}
                </option>
              ))}
            </select>
            <button
              className="btn"
              disabled={!matches.length}
              onClick={() => study(queue.length ? queue : matches.slice(0, 10), mode, deck)}
            >
              <I n="Play" z={16} />
              {queue.length ? 'Study ' + queue.length : 'Practice'}
            </button>
            {matches.length > 0 && (
              <>
                <button className="outline" onClick={save} disabled={busy}>
                  {busy ? 'Working…' : 'Export .apkg'}
                </button>
                <button
                  className="outline"
                  onClick={() => download('hanzi-cards.json', JSON.stringify(matches))}
                >
                  JSON
                </button>
              </>
            )}
          </div>
          {mode === 7 && (
            <p className="notice">
              Cards without a sentence use a missing-character or translation prompt.
            </p>
          )}
          <input
            placeholder="Filter by word, meaning or tag"
            aria-label="Filter cards"
            value={q}
            onChange={(e) => query(e.target.value)}
          />
          {!cards.length && (
            <p className="notice">
              No cards here yet.{' '}
              <button className="textlink" onClick={() => go('Dictionary')}>
                Find words
              </button>
            </p>
          )}
          {matches.slice(0, limit).map((w) => (
            <div key={w.id} className="deckword">
              <Row w={w} />
              {s.lists[deck]?.includes(w.id) && deck !== 'My words' && (
                <button
                  aria-label="Remove from deck"
                  onClick={() =>
                    set((v) => ({
                      ...v,
                      lists: { ...v.lists, [deck]: v.lists[deck].filter((id) => id !== w.id) },
                    }))
                  }
                >
                  <I n="Minus" z={16} />
                </button>
              )}
            </div>
          ))}
          {matches.length > limit && (
            <button className="outline" onClick={() => more(limit + 40)}>
              Show more
            </button>
          )}
        </div>
      )}
      {modal && (
        <Modal title={modal} close={() => edit('')}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              const values = Object.fromEntries(new FormData(e.currentTarget))
              if (modal === 'New deck') {
                const k = String(values.name).trim()
                if (
                  !validName(k) ||
                  k in sets ||
                  k.split('::').some((_, i) =>
                    Object.hasOwn(
                      course.decks,
                      k
                        .split('::')
                        .slice(0, i + 1)
                        .join('::')
                    )
                  )
                )
                  return toast('Enter a unique, valid deck name.')
                set((v) => ({ ...v, lists: { ...v.lists, [k]: [] } }))
                edit('')
                select(k)
                dest(k)
                query('')
              } else
                try {
                  insert([values])
                } catch (e) {
                  toast(String(e))
                }
            }}
          >
            {modal === 'New deck' ? (
              <>
                <label>
                  Deck or subdeck
                  <input name="name" placeholder="Travel::Places" required maxLength={90} />
                </label>
                <button className="btn">Create deck</button>
              </>
            ) : (
              <>
                <label>
                  Destination
                  <select value={target} onChange={(e) => dest(e.target.value)}>
                    {Object.keys(lists).map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
                {modal === 'New card' ? (
                  <>
                    {[
                      ['s', 'Chinese / front'],
                      ['e', 'English / back'],
                      ['p', 'Pinyin'],
                      ['t', 'Traditional'],
                      ['tags', 'Tags'],
                      ['example', 'Example sentence'],
                    ].map(([k, title], i) => (
                      <label key={k}>
                        {title}
                        <input name={k} required={i < 2} />
                      </label>
                    ))}
                    <button className="btn">Save card</button>
                  </>
                ) : (
                  <>
                    <p>
                      CSV or TSV columns in order — front, back, pinyin, traditional, tags, example. JSON
                      accepts an array of cards. Anki imports text fields only. Media and scheduling stay
                      in Anki.
                    </p>
                    <input
                      disabled={busy}
                      type="file"
                      accept=".apkg,.json,.csv,.tsv"
                      onChange={(e) => {
                        const f = e.target.files?.[0]
                        if (f) load(f)
                        e.target.value = ''
                      }}
                    />
                    {busy && <p>Reading cards…</p>}
                  </>
                )}
              </>
            )}
          </form>
        </Modal>
      )}
    </>
  )
}
export function Study() {
  const { s, set, arg, go, show, sound, course } = useApp()
  const queue = arg.queue || [],
    [i, next] = useState(0),
    [flip, turn] = useState(false),
    [gradeCount, success] = useState(0),
    [mode, change] = useState(arg.mode || 0)
  const w = queue[i],
    cn = w ? show(w) : '',
    ex = w ? examples(w.s)[0] : null,
    listen = [2, 3, 8].includes(mode)
  const close = () =>
    go('Flashcards', {
      deck:
        arg.deck &&
        (s.lists[arg.deck] || course.decks[arg.deck] || ['Due now', 'Difficult'].includes(arg.deck))
          ? arg.deck
          : undefined,
    })
  function grade(g: number) {
    const time = Date.now(),
      key = w.id
    set((v) => ({
      ...v,
      cards: { ...v.cards, [key]: rate(v.cards[key], g, time, v.profile.retention) },
      history: [
        ...v.history,
        {
          time,
          skill: listen ? 'Listening' : mode === 6 ? 'Writing' : 'Reading',
          ok: Number(g > 1),
          n: 1,
          id: key,
          review: true,
          first: !v.cards[key],
        },
      ],
    }))
    if (g > 1) success((n) => n + 1)
    turn(false)
    next(i + 1)
  }
  useEffect(() => {
    if (listen && w) sound(w.s)
  }, [i, mode])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        !w ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        /SELECT|INPUT|TEXTAREA/.test((e.target as HTMLElement).tagName) ||
        e.repeat
      )
        return
      if (e.key === ' ') {
        e.preventDefault()
        turn(true)
      }
      if (e.key.toLowerCase() === 'r') sound(w.s)
      if (flip && /^[1-4]$/.test(e.key)) grade(+e.key)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  if (!w)
    return (
      <div className="reader panel center">
        <div className="stamp">好</div>
        <h1>Session complete</h1>
        <p>
          {gradeCount} recalled · {i - gradeCount} marked Again
        </p>
        <div className="actions">
          <button className="outline" onClick={() => go('Flashcards')}>
            All decks
          </button>
          <button className="btn" onClick={() => go('Plan')}>
            Daily session <I n="ArrowRight" />
          </button>
        </div>
      </div>
    )
  const sentence = w.example || ex?.cn || '',
    gap = sentence.includes(w.s)
      ? sentence.replace(w.s, '____')
      : cn.length > 1
      ? cn.slice(0, -1) + '＿ · ' + gloss(w.e)
      : gloss(w.e)
  const prompt = [
    cn,
    gloss(w.e),
    'What does it mean?',
    'Which characters?',
    cn,
    w.p || gloss(w.e),
    gloss(w.e),
    gap,
    'Which tone starts the word?',
  ][mode]
  const now = Date.now()
  return (
    <div className="reader">
      <div className="between top">
        <button className="row muted" onClick={close}>
          <I n="X" /> End
        </button>
        <select
          value={mode}
          aria-label="Study mode"
          onChange={(e) => {
            change(+e.target.value)
            turn(false)
          }}
        >
          {modes.map((m, n) => (
            <option key={m} value={n}>
              {m}
            </option>
          ))}
        </select>
        <b>
          {i + 1} / {queue.length}
        </b>
      </div>
      <progress value={i} max={queue.length} />
      <div key={i + '-' + Number(flip)} className={'panel card ' + (flip ? 'turned' : '')}>
        <div className="between">
          <span className="kicker">{flip ? 'Answer' : arg.deck}</span>
          {flip && <Save w={w} />}
        </div>
        {!flip ? (
          <div className="front">
            {listen && (
              <button aria-label="Play word" className="play" onClick={() => sound(w.s)}>
                <I n="Volume2" z={35} />
              </button>
            )}
            <div className={prompt.length < 6 ? 'cn big' : 'prompt'}>{prompt}</div>
            {mode === 6 && <Sketch />}
            {!listen && mode !== 6 && <Sound text={w.s} />}
          </div>
        ) : (
          <div className="front">
            <div className={'cn ' + (cn.length < 6 ? 'big' : 'prompt')}>{cn}</div>
            <div className="row">
              <h2 className="red">{w.p}</h2>
              <Sound text={w.s} />
            </div>
            {mode === 8 && w.p && (
              <p>
                Tone {tone(w.p.split(' ')[0])} · {tones[tone(w.p.split(' ')[0]) - 1]}
              </p>
            )}
            <h3>{gloss(w.e)}</h3>
            {cn.length > 1 && <span className="muted">{Array.from(cn).join(' + ')}</span>}
            {sentence && (
              <div className="quote">
                <b>{sentence}</b>
                <p>{!w.example && ex?.en}</p>
                {!w.example && ex?.id.startsWith('tatoeba-') && <small>Tatoeba · CC BY 2.0 FR</small>}
              </div>
            )}
          </div>
        )}
      </div>
      {!flip ? (
        <button className="btn full" onClick={() => turn(true)}>
          Show answer <kbd>Space</kbd>
        </button>
      ) : (
        <div className="grades">
          {['Again', 'Hard', 'Good', 'Easy'].map((v, j) => (
            <button className={'g' + j} key={v} onClick={() => grade(j + 1)}>
              {v}
              <small>{interval(rate(s.cards[w.id], j + 1, now, s.profile.retention).due - now)}</small>
            </button>
          ))}
        </div>
      )}
      <p className="hint center">Space to reveal · 1–4 to rate · R to replay · Esc to exit</p>
    </div>
  )
}
