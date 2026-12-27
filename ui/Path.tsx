import React, { useState, useMemo } from 'react'
import { I, Row, Section, Sound, shuffle, useApp } from './base'
import { examples, lessons, levels, hname, Lesson } from '../lib/course'
import { gloss } from '../lib/dictionary'
export function Path() {
  const { current, course, s, go } = useApp(),
    [level, choose] = useState(current.level)
  const unit = course.path.filter((l) => l.level === level),
    n = unit.filter((l) => s.passed.includes(l.id)).length
  const can = (l: Lesson) => l.level < s.profile.start || l === current || s.passed.includes(l.id)
  return (
    <>
      <div className="tabs scroll">
        {levels.map((k, i) => (
          <button key={k} className={i === level ? 'sel' : ''} onClick={() => choose(i)}>
            Level {i}
          </button>
        ))}
      </div>
      <div className="panel list">
        <Section
          title={levels[level]}
          sub={n + ' of ' + unit.length + ' lessons passed · Score at least 80% to advance'}
        />
        {level > 0 && (
          <p className="notice">
            {hname(Math.min(level, 7))} ·{' '}
            {level >= 7 ? 'Teaching sequence within the combined 7–9 list. ' : ''}Vocabulary in groups of
            ten, ordered by frequency where available.{' '}
            <button
              className="textlink"
              onClick={() => go('Flashcards', { deck: hname(Math.min(level, 7)) })}
            >
              Open deck
            </button>
          </p>
        )}
        {unit.map((l, i) => (
          <button
            key={l.id}
            className={'listrow ' + (l === current ? 'current' : '')}
            disabled={!can(l)}
            onClick={() => go('Lesson', { lesson: l })}
          >
            <span className="square">
              {s.passed.includes(l.id) ? (
                <I n="Check" />
              ) : can(l) ? (
                String(i + 1).padStart(2, '0')
              ) : (
                <I n="Lock" z={17} />
              )}
            </span>
            <div>
              <b>{l.title}</b>
              <p>{l.words.slice(0, 6).join(' · ')}</p>
            </div>
            {can(l) && <I n="ChevronRight" />}
          </button>
        ))}
      </div>
    </>
  )
}
export function Grammar() {
  const { go } = useApp(),
    [q, query] = useState('')
  const found = lessons
    .slice(7)
    .filter((l) => (l.cn + l.title + l.body + l.en).toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <input
        className="space"
        placeholder="Search patterns, Chinese or English"
        aria-label="Search grammar"
        value={q}
        onChange={(e) => query(e.target.value)}
      />
      <div className="grid2">
        {!found.length && <p>No matching lessons.</p>}
        {found.map((l) => (
          <button key={l.id} className="panel grammar" onClick={() => go('Lesson', { lesson: l })}>
            <small className="kicker">LEVEL {l.level}</small>
            <h2>{l.title}</h2>
            <p className="cn">{l.cn}</p>
            <p className="muted">{l.en}</p>
          </button>
        ))}
      </div>
    </>
  )
}
export function LessonView() {
  const { arg, db, current, course, go, s, set, log, show, study } = useApp(),
    l = arg.lesson || current
  const words = useMemo(() => l.set || db.words(l.words.join(' ')), [l])
  const [ear, listen] = useState(false)
  const [phase, step] = useState(-1),
    [choice, answer] = useState(''),
    [score, points] = useState(0),
    [attempt, retry] = useState(0)
  const questions = useMemo(() => {
    const qs = l.set ? [] : [{ prompt: l.q, answer: l.a[0], opts: shuffle(l.a), audio: '' }]
    const pool = words.map((w) => gloss(w.e))
    for (const [i, w] of shuffle(words)
      .slice(0, l.set ? 10 : 3)
      .entries()) {
      const ans = gloss(w.e),
        others = shuffle([...new Set(pool.filter((z) => z !== ans))]).slice(0, 3)
      if (others.length)
        qs.push({ prompt: show(w), answer: ans, opts: shuffle([ans, ...others]), audio: w.s })
    }
    return qs
  }, [l, attempt])
  const q = questions[phase],
    pass = score >= questions.length * 0.8,
    over = phase >= questions.length
  const next = () => {
    if (phase === questions.length - 1 && pass)
      set((v) => ({ ...v, passed: Array.from(new Set([...v.passed, l.id])) }))
    step(phase + 1)
    answer('')
  }
  return (
    <div className="reader">
      <div className="between top">
        <button className="row muted" onClick={() => go('Learning Path')}>
          <I n="ArrowLeft" /> Learning Path
        </button>
        <span className="kicker">
          Level {l.level} · {levels[l.level]}
        </span>
      </div>
      <div className="panel lesson">
        {phase < 0 ? (
          <>
            <h1>{l.title}</h1>
            <p className="body">{l.body}</p>
            {l.cn && (
              <div className="quote">
                <div className="row">
                  <span className="cn">{l.cn}</span>
                  <Sound text={l.cn} />
                </div>
                <p className="red">{l.py}</p>
                <p>{l.en}</p>
              </div>
            )}
            <Section title="Listen and repeat" />
            {words.map((w) => (
              <Row key={w.id} w={w} />
            ))}
            {l.set &&
              words
                .flatMap((w) => examples(w.s).slice(0, 1))
                .filter((v, i, a) => a.findIndex((e) => e.id === v.id) === i)
                .slice(0, 3)
                .map((e) => (
                  <details key={e.id} className="quote">
                    <summary>{e.cn}</summary>
                    <Sound text={e.cn} />
                    <p>{e.py}</p>
                    <p>{e.en}</p>
                    {e.id.startsWith('tatoeba-') && <small>Tatoeba · CC BY 2.0 FR</small>}
                  </details>
                ))}
            <label className="row">
              <input type="checkbox" checked={ear} onChange={(e) => listen(e.target.checked)} /> Test
              vocabulary by ear
            </label>
            <div className="actions">
              <button className="outline" onClick={() => study(words, 0, l.title)}>
                Study cards
              </button>
              <button className="btn" onClick={next}>
                Check understanding <I n="ArrowRight" />
              </button>
            </div>
          </>
        ) : over ? (
          <div className="center">
            <div className="stamp">{pass ? '好' : '习'}</div>
            <h1>{pass ? 'Lesson passed' : 'Try once more'}</h1>
            <p>
              {score} of {questions.length} correct
            </p>
            <div className="actions">
              {!pass && (
                <button
                  className="outline"
                  onClick={() => {
                    retry(attempt + 1)
                    step(-1)
                    points(0)
                  }}
                >
                  Read again
                </button>
              )}
              <button className="btn" onClick={() => go(pass ? 'Plan' : 'Learning Path')}>
                {pass ? 'Daily session' : 'Learning path'}
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="kicker">
              Check {phase + 1} / {questions.length}
            </p>
            <progress max={questions.length} value={phase + 1} />
            <div className="row prompt">
              <h2>{ear && q.audio && !choice ? 'Listen and choose the meaning' : q.prompt}</h2>
              {q.audio && <Sound text={q.audio} />}
            </div>
            {q.opts.map((o) => (
              <button
                key={o}
                disabled={!!choice}
                className={
                  'choice ' + (choice ? (o === q.answer ? 'correct' : o === choice ? 'wrong' : '') : '')
                }
                onClick={() => {
                  answer(o)
                  const ok = Number(o === q.answer)
                  points(score + ok)
                  log({
                    skill: q.audio ? (ear ? 'Listening' : 'Reading') : 'Grammar',
                    ok,
                    n: 1,
                    id: l.id,
                  })
                }}
              >
                {o}
              </button>
            ))}
            {choice && (
              <div className="between actions">
                <b>{choice === q.answer ? 'Correct' : 'Answer · ' + q.answer}</b>
                <button className="btn" onClick={next}>
                  Continue <I n="ArrowRight" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
