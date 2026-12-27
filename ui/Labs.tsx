import React, { useEffect, useRef, useState, useMemo } from 'react'
import { I, Section, Sound, Save, Row, useApp, shuffle } from './base'
import recorded from '../lib/recordings.json'
import Writer from '../lib/writer'
import { Entry, Graphics, loadInk, band, gloss, normalize, entry } from '../lib/dictionary'
import { examples, anti, similar, groups, lessons, tones } from '../lib/course'
import { match } from '../lib/recognize'
export function Sketch({ onChoose }: { onChoose?: (c: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    [lines, draw] = useState<number[][][]>([]),
    active = useRef(false)
  const [suggest, set] = useState<string[]>([]),
    [loading, wait] = useState(false),
    { toast } = useApp()
  const position = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect()
    return [((e.clientX - r.left) * 480) / r.width, ((e.clientY - r.top) * 480) / r.height]
  }
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    ctx.clearRect(0, 0, 480, 480)
    ctx.strokeStyle = '#29231e'
    ctx.lineWidth = 12
    ctx.lineJoin = ctx.lineCap = 'round'
    for (const l of lines) {
      ctx.beginPath()
      ctx.moveTo(l[0][0], l[0][1])
      l.forEach(([x, y]) => ctx.lineTo(x, y))
      ctx.stroke()
    }
  }, [lines])
  return (
    <div className="stack center">
      <canvas
        className="paper"
        aria-label="Freehand character pad"
        width="480"
        height="480"
        ref={canvas}
        onPointerDown={(e) => {
          active.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          set([])
          draw([...lines, [position(e)]])
        }}
        onPointerMove={(e) => {
          if (!active.current) return
          const p = position(e)
          draw((v) => v.map((l, i) => (i === v.length - 1 ? [...l, p] : l)))
        }}
        onPointerCancel={() => (active.current = false)}
        onPointerUp={() => (active.current = false)}
      />
      <div className="actions">
        <button
          className="outline"
          onClick={() => {
            draw([])
            set([])
          }}
        >
          Clear
        </button>
        <button
          className="outline"
          disabled={!lines.length}
          onClick={() => {
            draw(lines.slice(0, -1))
            set([])
          }}
        >
          Undo
        </button>
        {onChoose && (
          <button
            className="btn"
            disabled={loading || !lines.length}
            onClick={async () => {
              wait(true)
              try {
                const matches = match(lines, await loadInk())
                set(matches)
                if (!matches.length) toast('No matches. Check your stroke count.')
              } catch {
                toast('Unable to load stroke data.')
              } finally {
                wait(false)
              }
            }}
          >
            {loading ? 'Matching…' : 'Find matches'}
          </button>
        )}
      </div>
      {onChoose && (
        <p className="hint">
          Write one character in stroke order. Suggestions use shape, direction and stroke count.
        </p>
      )}
      <div className="chips">
        {suggest.map((c) => (
          <button className="cn" key={c} onClick={() => onChoose?.(c)}>
            {c}
          </button>
        ))}
      </div>
    </div>
  )
}
export function Search() {
  const { db, arg, show, go, add, s } = useApp(),
    [q, query] = useState(arg.word || ''),
    [ink, toggle] = useState(false),
    [selected, pick] = useState<Entry>(),
    [list, target] = useState('My words')
  const results = useMemo(
    () => (q.trim() ? db.search(q) : db.words('你好 谢谢 学习 朋友 中国 水 山 爱 再见 家 好 茶')),
    [q, db]
  )
  const w = selected || results[0]
  const choose = (c: string) => {
    query(c)
    pick(undefined)
    toggle(false)
  }
  const relation = (sets: string[]) =>
    sets.flatMap((pair) =>
      pair.split(' ').includes(w.s) ? pair.split(' ').filter((v) => v !== w.s) : []
    )
  const related = useMemo(
    () =>
      w
        ? db
            .search(w.s, 90)
            .filter((i) => i.s !== w.s && i.s.includes(w.s) && i.s.length <= 5)
            .filter((v, i, a) => a.findIndex((a) => a.s === v.s) === i)
            .slice(0, 5)
        : [],
    [w]
  )
  return (
    <>
      <div className="lookup row">
        <I n="Search" />
        <input
          autoFocus
          aria-label="Dictionary search"
          placeholder="Chinese, English or pinyin…"
          value={q}
          onChange={(e) => choose(e.target.value)}
        />
        {q && (
          <button aria-label="Clear search" onClick={() => choose('')}>
            <I n="X" />
          </button>
        )}
        <button className="outline" aria-label="Handwriting search" onClick={() => toggle(!ink)}>
          <I n="Brush" />
          <span>Draw</span>
        </button>
      </div>
      {ink && (
        <div className="panel space">
          <Sketch onChoose={choose} />
        </div>
      )}
      {!w ? (
        <div className="panel">No matches. Try a shorter word or unaccented pinyin.</div>
      ) : (
        <div className="lookupgrid">
          <div className="panel results">
            <small className="kicker">{q ? 'Matches' : 'Start here'}</small>
            {results.map((v) => (
              <button className={v === w ? 'picked' : ''} key={v.id} onClick={() => pick(v)}>
                <span className="cn">{show(v)}</span>
                <span className="red">{v.p}</span>
                <p>{gloss(v.e)}</p>
              </button>
            ))}
          </div>
          <div className="panel detail">
            <div className="between">
              <small className="kicker">{w.h ? 'HSK ' + band(w.h) + ' · 2025' : 'Dictionary'}</small>
              <div className="row">
                <Sound text={w.s} />
                <Save w={w} />
              </div>
            </div>
            <h1 className="cn">{show(w)}</h1>
            <h2 className="red">{w.p}</h2>
            <p className="muted">
              {w.s !== w.t ? 'Simplified ' + w.s + ' · Traditional ' + w.t + ' ' : ''}
              {w.pos}
              {Object.hasOwn(recorded, w.s) && ' · Native recording'}
            </p>
            <ol>
              {w.e.split(' • ').map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ol>
            {Object.keys(s.lists).length > 1 && (
              <div className="row">
                <select aria-label="Target deck" value={list} onChange={(e) => target(e.target.value)}>
                  {Object.keys(s.lists).map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
                <button className="outline" onClick={() => add(w, list)}>
                  {s.lists[list].includes(w.id) ? 'Remove' : 'Add to deck'}
                </button>
              </div>
            )}
            {examples(w.s)
              .slice(0, 2)
              .map((l) => (
                <div key={l.id} className="quote">
                  <div className="row">
                    <span className="cn">{l.cn}</span>
                    <Sound text={l.cn} />
                  </div>
                  <p>{l.py}</p>
                  <p>{l.en}</p>
                  {l.id.startsWith('tatoeba-') && (
                    <p className="hint">Tatoeba contributors · CC BY 2.0 FR</p>
                  )}
                </div>
              ))}
            {Array.from(new Set(show(w)))
              .filter((c) => db.meta[c])
              .map((c) => {
                const [rad, parts, n] = db.meta[c]
                return (
                  <button key={c} className="listrow" onClick={() => go('Handwriting', { word: c })}>
                    <span className="cn">{c}</span>
                    <div>
                      Radical {rad} · {n} strokes
                      <p>{parts !== '？' ? parts + ' · ' : ''}Practice writing</p>
                    </div>
                    <I n="ChevronRight" />
                  </button>
                )
              })}
            {Object.entries({
              Combinations: related.map((v) => v.s),
              'Similar meanings': relation(similar),
              Opposites: relation(anti),
            }).map(
              ([k, a]) =>
                a.length > 0 && (
                  <div className="chips" key={k}>
                    <b>{k}</b>
                    {a.map((v) => (
                      <button key={v} onClick={() => choose(v)}>
                        {v}
                      </button>
                    ))}
                  </div>
                )
            )}
            <p className="hint">
              {w.s === '精彩纷呈' ? 'HSK1.org · HSK 7–9' : 'CC-CEDICT · CC BY-SA 4.0'} ·{' '}
              <button className="textlink" onClick={() => go('Settings')}>
                Sources
              </button>
            </p>
          </div>
        </div>
      )}
    </>
  )
}
function Character({ char, stage, run }: { char: string; stage: number; run: number }) {
  const { log, s } = useApp(),
    [message, say] = useState('Loading brush strokes…'),
    el = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let writer: any,
      live = true
    const box = el.current!
    loadInk()
      .then((data) => {
        if (!live) return
        const model = data[char],
          n = model.strokes.length,
          width = Math.min(340, box.clientWidth || 300)
        const speed = s.profile.motion ? 1.1 : 15
        writer = Writer.create(box, char, {
          width,
          height: width,
          padding: 20,
          charDataLoader: () => model,
          showCharacter: false,
          showOutline: stage !== 2,
          strokeColor: '#221e1b',
          radicalColor: '#c9392c',
          outlineColor: '#e3dbd0',
          drawingColor: '#423b33',
          highlightColor: '#00a86b',
          strokeAnimationSpeed: speed,
          delayBetweenStrokes: s.profile.motion ? 320 : 20,
          strokeFadeDuration: 50,
          acceptBackwardsStrokes: false,
        })
        if (stage === 0) {
          say('Watch the strokes in order.')
          if (!s.profile.motion) {
            writer.showCharacter()
            say(n + ' strokes')
          } else
            writer.animateCharacter({
              onComplete: () => live && say('Ready to trace · ' + n + ' strokes'),
            })
        } else {
          say(
            stage === 1
              ? 'Trace the outline, one stroke at a time.'
              : 'Write from memory. The guide is hidden.'
          )
          writer.quiz({
            showHintAfterMisses: stage === 1 ? 2 : false,
            onMistake: (r: any) =>
              live &&
              say('Try stroke ' + (r.strokeNum + 1) + ' again. Check its direction and starting point.'),
            onCorrectStroke: (r: any) => live && say('Correct · ' + (r.strokeNum + 1) + ' / ' + n),
            onComplete: (r: any) => {
              if (!live) return
              say('Complete · ' + n + ' accepted strokes, ' + r.totalMistakes + ' corrections')
              log({
                skill: 'Writing',
                id: (stage === 2 ? 'ink:' : 'trace:') + char,
                n: n + r.totalMistakes,
                ok: n,
              })
            },
          })
        }
      })
      .catch(() => live && say('Could not open this character. Try another or reload.'))
    return () => {
      live = false
      writer?.cancelQuiz()
      writer?.pauseAnimation()
      writer?.target?.dispose?.()
      box.replaceChildren()
    }
  }, [char, stage, run])
  return (
    <>
      <div ref={el} className="paper writer" />
      <p role="status" className="feedback">
        {message}
      </p>
    </>
  )
}
export function Writing() {
  const { db, arg, go, toast } = useApp(),
    [c, select] = useState(arg.word || '永'),
    [stage, step] = useState(0),
    [run, replay] = useState(0),
    [q, type] = useState('')
  const meta = db.meta[c],
    w = db.pick(c)
  function choose(v: string) {
    if (!db.meta[v]) return toast('No stroke data for this character.')
    select(v)
    step(0)
    type('')
  }
  return (
    <div className="labgrid">
      <div className="panel center">
        <div className="tabs">
          {['Watch', 'Trace', 'Recall', 'Freehand'].map((t, i) => (
            <button key={t} className={stage === i ? 'sel' : ''} onClick={() => step(i)}>
              {t}
            </button>
          ))}
        </div>
        {stage === 3 ? (
          <Sketch onChoose={choose} />
        ) : meta ? (
          <>
            <Character char={c} stage={stage} run={run} />
            <div className="actions">
              <button className="outline" onClick={() => replay(run + 1)}>
                <I n="RotateCcw" z={16} />
                {stage ? 'Restart' : 'Replay'}
              </button>
              <button className="btn" onClick={() => step((stage + 1) % 3)}>
                {['Trace it', 'Write from memory', 'Watch again'][stage]}
                <I n="ArrowRight" />
              </button>
            </div>
          </>
        ) : (
          <p>No stroke data. Select a character from the list.</p>
        )}
      </div>
      <div className="panel">
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault()
            choose(Array.from(q.trim())[0])
          }}
        >
          <input
            aria-label="Character"
            value={q}
            placeholder="Enter a character"
            onChange={(e) => type(e.target.value)}
            required
          />
          <button className="outline">Load</button>
        </form>
        <div className="chips">
          {Array.from('一二十人木水永你好吗学愛').map((v) => (
            <button key={v} className="cn" onClick={() => choose(v)}>
              {v}
            </button>
          ))}
        </div>
        {meta && (
          <>
            <div className="line" />
            <div className="row">
              <h1 className="cn">{stage === 2 ? '？' : c}</h1>
              <h2 className="red">{w?.p || meta[5][0]}</h2>
              <Sound text={c} />
            </div>
            <p>{w ? gloss(w.e) : meta[4]}</p>
            {stage !== 2 && (
              <>
                <div className="notice">
                  {meta[2]} strokes · Radical <b className="red">{meta[0]}</b>
                  {meta[1] !== '？' && <p>Structure {meta[1]}</p>}
                </div>
                <p>{meta[3]}</p>
              </>
            )}
            <button className="textlink" onClick={() => go('Dictionary', { word: c })}>
              View dictionary <I n="ArrowRight" />
            </button>
          </>
        )}
        <p className="hint">
          Hanzi Writer · Make Me a Hanzi. Red strokes indicate the radical where annotated. Arphic ©
          1999, no warranty. Redistribution under the Arphic Public License in Settings.
        </p>
      </div>
    </div>
  )
}
function Recorder({ text }: { text: string }) {
  const { toast, log } = useApp(),
    ref = useRef<MediaRecorder | null>(null),
    url = useRef(''),
    recognizer = useRef<any>(null)
  const [recording, set] = useState(false),
    [clip, save] = useState(''),
    [heard, say] = useState(''),
    [busy, wait] = useState(false)
  const Speech =
    typeof window !== 'undefined' &&
    ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)
  useEffect(
    () => () => {
      if (ref.current) {
        ref.current.onstop = null
        ref.current.stream.getTracks().forEach((t) => t.stop())
      }
      if (url.current) URL.revokeObjectURL(url.current)
      recognizer.current?.abort()
    },
    []
  )
  async function record() {
    if (recording) {
      ref.current?.stop()
      return
    }
    let stream: MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const m = (ref.current = new MediaRecorder(stream)),
        chunks: Blob[] = []
      m.ondataavailable = (e) => chunks.push(e.data)
      m.onstop = () => {
        stream?.getTracks().forEach((t) => t.stop())
        if (url.current) URL.revokeObjectURL(url.current)
        save((url.current = URL.createObjectURL(new Blob(chunks, { type: m.mimeType }))))
        set(false)
      }
      m.start()
      set(true)
      setTimeout(() => {
        if (m.state === 'recording') m.stop()
      }, 30000)
    } catch {
      stream?.getTracks().forEach((t) => t.stop())
      toast('Microphone unavailable. Allow mic access in a supported browser.')
    }
  }
  function recognize() {
    try {
      const r = (recognizer.current = new Speech())
      r.lang = 'zh-CN'
      r.interimResults = false
      r.onresult = (e: any) => {
        const transcript = e.results[0][0].transcript,
          clean = (x: string) => x.replace(/[\p{P}\s]/gu, '')
        say(transcript)
        log({ skill: 'Speaking', n: 1, ok: Number(clean(transcript) === clean(text)), id: text })
      }
      r.onend = () => wait(false)
      r.onerror = () => {
        wait(false)
        toast('Recognition unavailable. Try recording instead.')
      }
      r.start()
      wait(true)
    } catch {
      wait(false)
      toast('Speech recognition could not start.')
    }
  }
  return (
    <>
      <div className="actions">
        <button className="btn" disabled={busy} onClick={record}>
          <I n={recording ? 'Square' : 'Mic'} />
          {recording ? 'Stop recording' : 'Record myself'}
        </button>
        {Speech && (
          <button disabled={busy || recording} className="outline" onClick={recognize}>
            {busy ? 'Listening…' : 'Transcribe speech'}
          </button>
        )}
      </div>
      {clip && <audio src={clip} controls />}
      {heard && <p className="notice">Heard “{heard}”</p>}
      <p className="hint">
        Recordings stay in this view.{' '}
        {Speech
          ? 'Your browser may send audio to its recognition service for transcription.'
          : 'This browser does not support speech recognition.'}{' '}
        Transcript matches do not measure pronunciation or tones.
      </p>
    </>
  )
}
export function Pronunciation() {
  const { arg, s, set, sound, log, db, current } = useApp(),
    [tab, choose] = useState(arg.tab || 0),
    [group, pair] = useState(0),
    [turn, next] = useState(0),
    [answer, mark] = useState(''),
    [typed, type] = useState(''),
    [phrase, edit] = useState('你好')
  const [task, mode] = useState(0),
    w = groups[group].split(' ')
  const pool = lessons.filter((l) => l.level <= Math.max(current.level, 1))
  const test = useMemo(() => {
    const idx = Math.floor(Math.random() * w.length),
      l = shuffle(pool)[0]
    return task === 0
      ? { text: w[idx], answer: String(idx + 1), options: w.map((_, i) => String(i + 1)) }
      : {
          text: l.cn,
          answer: task === 1 ? l.en : l.cn,
          options:
            task === 1
              ? shuffle([
                  l.en,
                  ...shuffle(pool.filter((k) => k !== l))
                    .slice(0, 3)
                    .map((k) => k.en),
                ])
              : [],
        }
  }, [turn, task, group])
  const clean = (v: string) => v.replace(/[\s\p{P}]/gu, '')
  function check(v: string) {
    if (answer || !clean(v)) return
    mark(v)
    log({ skill: 'Listening', ok: Number(clean(test.answer) === clean(v)), n: 1, id: test.text })
  }
  function reset() {
    mark('')
    type('')
    next((v) => v + 1)
  }
  return (
    <div className="panel listen">
      <div className="tabs scroll">
        {['Tone studio', 'Listening', 'Dictation', 'Speaking'].map((t, i) => (
          <button
            key={t}
            className={tab === i ? 'sel' : ''}
            onClick={() => {
              choose(i)
              mode(i === 2 ? 2 : 0)
              reset()
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="between rowwrap">
        {tab <= 1 && task === 0 ? (
          <select
            aria-label="Minimal pair set"
            value={group}
            onChange={(e) => {
              pair(+e.target.value)
              reset()
            }}
          >
            {['ma', 'yi', 'shu', 'shi'].map((v, i) => (
              <option key={v} value={i}>
                Sound · {v}
              </option>
            ))}
          </select>
        ) : (
          <span />
        )}
        <label className="row">
          Speed{' '}
          <input
            type="range"
            min=".5"
            max="1.3"
            step=".05"
            value={s.profile.speed}
            onChange={(e) => set({ ...s, profile: { ...s.profile, speed: Number(e.target.value) } })}
          />
          {s.profile.speed.toFixed(2)}×
        </label>
      </div>
      {tab === 0 ? (
        <>
          <Section
            title="Listen for pitch"
            sub="Choose a syllable. Follow the contour with your voice."
          />
          <div className="contours">
            {w.map((v, i) => (
              <button className="choice" key={v} onClick={() => sound(v)}>
                <span className="cn">{v}</span>
                <b>
                  {
                    ['mā má mǎ mà ma', 'yī yí yǐ yì', 'shū shú shǔ shù', 'shī shí shǐ shì'][group].split(
                      ' '
                    )[i]
                  }
                </b>
                <svg viewBox="0 0 100 64">
                  {[10, 30, 50].map((y) => (
                    <path key={y} d={'M5 ' + y + 'h90'} stroke="var(--line)" strokeDasharray="3 4" />
                  ))}
                  <path
                    d={
                      [
                        'M10 10 H90',
                        'M10 44 Q35 50 90 8',
                        'M10 35 Q45 80 90 15',
                        'M10 8 Q55 22 90 55',
                        'M30 30 L60 34',
                      ][i]
                    }
                    stroke="var(--accent)"
                    fill="none"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
                <small>{tones[i]}</small>
                <I n="Volume2" />
              </button>
            ))}
          </div>
          <p className="hint">
            These are reference contours. A neutral syllable is short and its pitch depends on context.
            Device speech may choose a different reading for isolated characters.
          </p>
          <button
            className="btn"
            onClick={() => {
              choose(1)
              reset()
            }}
          >
            Test my ear <I n="ArrowRight" />
          </button>
        </>
      ) : tab === 3 ? (
        <div className="center speak">
          <h2>Listen and repeat</h2>
          <div className="row">
            <input aria-label="Speaking prompt" value={phrase} onChange={(e) => edit(e.target.value)} />
            <Sound text={phrase} />
          </div>
          <div className="chips">
            {pool.slice(0, 6).map((l) => (
              <button key={l.id} onClick={() => edit(l.cn)}>
                {l.cn}
              </button>
            ))}
          </div>
          {phrase && <Recorder key={phrase} text={phrase} />}
        </div>
      ) : (
        <div className="center speak">
          {tab === 1 && (
            <select
              aria-label="Listening exercise"
              value={task}
              onChange={(e) => {
                mode(+e.target.value)
                reset()
              }}
            >
              <option value={0}>Identify the tone</option>
              <option value={1}>Sentence comprehension</option>
            </select>
          )}
          <h2>
            {
              [
                'Which tone do you hear?',
                'What does the sentence mean?',
                'Type what you hear in Chinese',
              ][task]
            }
          </h2>
          <button className="play" aria-label="Listen" onClick={() => sound(test.text)}>
            <I n="Volume2" z={36} />
          </button>
          {task === 2 ? (
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault()
                check(typed)
              }}
            >
              <input
                aria-label="Dictation answer"
                value={typed}
                disabled={!!answer}
                onChange={(e) => type(e.target.value)}
              />
              <button disabled={!!answer} className="outline">
                Check
              </button>
            </form>
          ) : (
            test.options.map((v) => (
              <button
                key={v}
                className={
                  'choice ' +
                  (answer ? (v === test.answer ? 'correct' : v === answer ? 'wrong' : '') : '')
                }
                disabled={!!answer}
                onClick={() => check(v)}
              >
                {task === 0 ? 'Tone ' + v + ' · ' + tones[+v - 1] : v}
              </button>
            ))
          )}
          {answer && (
            <>
              <p className="notice">
                {clean(answer) === clean(test.answer) ? 'Correct' : 'Answer'} · {test.text}{' '}
                {task !== 2 && ' · ' + test.answer}
              </p>
              <button className="btn" onClick={reset}>
                Next exercise <I n="ArrowRight" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
