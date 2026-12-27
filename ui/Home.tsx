import React from 'react'
import { I, Ring, Section, Sound, Save, useApp, pct, Row } from './base'
import { ratio, dateKey, offset, Skill } from '../lib/store'
import { examples, lessons, levels, hname } from '../lib/course'
import { Entry, gloss } from '../lib/dictionary'
const skills: Skill[] = ['Reading', 'Listening', 'Writing', 'Speaking']
function Activity() {
  const { stats } = useApp(),
    today = (new Date().getDay() + 6) % 7
  return (
    <div className="panel activity">
      <Section title="Study activity">
        <div className="legend">
          Less{' '}
          {[0, 1, 2, 3, 4].map((n) => (
            <i key={n} className={'heat h' + n} />
          ))}{' '}
          More
        </div>
      </Section>
      <div className="heatgrid">
        {Array.from({ length: 24 * 7 }, (_, i) => {
          const delta = i - 23 * 7 - today,
            day = dateKey(offset(delta)),
            n = stats.dates.get(day) || 0
          return (
            <div
              className={
                'heat h' + (delta > 0 ? 'future' : n >= 20 ? 4 : n >= 10 ? 3 : n >= 4 ? 2 : n ? 1 : 0)
              }
              key={day}
              title={day + ' · ' + n + ' activities'}
            />
          )
        })}
      </div>
    </div>
  )
}
function Daily() {
  const { s, stats, go, setup } = useApp(),
    d = (new Date().getDay() + 6) % 7
  return (
    <div className="panel daily">
      <div className="between">
        <h3>Daily goal</h3>
        <button aria-label="Change daily goal" className="muted" onClick={() => setup()}>
          <I n="SlidersHorizontal" z={17} />
        </button>
      </div>
      <button className="ringlink" onClick={() => go('Statistics')} title="Open study statistics">
        <Ring value={(s.seconds[dateKey()] || 0) / (0.6 * s.profile.minutes)}>
          <b>
            {stats.minutes}
            <span> / {s.profile.minutes}</span>
          </b>
          <small>minutes</small>
        </Ring>
      </button>
      <div className="week">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => (
          <div key={i} className={i === d ? 'today' : ''}>
            <span className={stats.dates.has(dateKey(offset(i - d))) ? 'done' : ''}>
              {stats.dates.has(dateKey(offset(i - d))) ? <I n="Check" z={14} /> : day}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
export function Home() {
  const { s, stats, go, db, show, current, course, setup, study } = useApp()
  const words = lessons
    .slice(0, 19)
    .flatMap((l) => l.words.filter((w) => l.cn.includes(w) && w.length < 3 && db.pick(w)))
  const w = db.pick(words[Math.floor(offset(0) / 86400000) % words.length])!,
    ex = examples(w.s)[0]
  const unit = course.path.filter((l) => l.level === current.level),
    num = unit.indexOf(current) + 1
  const start = () => (s.profile.setup ? go('Plan') : setup(true))
  return (
    <div className="dash">
      <div className="hero">
        <div className="kicker">
          <span className="dot" /> LEVEL {current.level}
          <i /> LESSON {String(num).padStart(2, '0')}
        </div>
        <h2>{current.title}</h2>
        <p>
          {current.id === 'l0'
            ? 'Learn how pitch changes the meaning of a word.'
            : current.set
            ? 'Listen, recall and check your understanding.'
            : current.body.split('. ')[0] + '.'}
        </p>
        <button className="btn" onClick={start}>
          {s.history.length ? 'Continue learning' : 'Start learning'} <I n="ArrowRight" z={18} />
        </button>
      </div>
      <Daily />
      <div className="practice">
        <Section title="Today’s practice">
          <button className="textlink" onClick={() => go('Plan')}>
            View plan <I n="ArrowRight" z={15} />
          </button>
        </Section>
        <div className="tiles">
          {['Flashcards', 'Handwriting', 'Listening'].map((title, i) => (
            <button
              key={i}
              className="panel tile"
              onClick={() =>
                i === 0
                  ? go('Flashcards')
                  : i === 1
                  ? go('Handwriting')
                  : go('Pronunciation', { tab: 1 })
              }
            >
              <div className={'art a' + i} />
              <h3>{title}</h3>
              <div className="between">
                <span>
                  {i === 0
                    ? stats.due.length +
                      ' due · ' +
                      Math.min(5, course.decks['First 100 words'].filter((w) => !s.cards[w.id]).length) +
                      ' new'
                    : i === 1
                    ? 'Stroke practice'
                    : 'Tone training'}
                </span>
                <I n="ArrowUpRight" z={17} />
              </div>
            </button>
          ))}
        </div>
      </div>
      <div className="panel wordofday">
        <div className="between">
          <h3>Word of the day</h3>
          <Save w={w} />
        </div>
        <div className="dayword">
          <button className="cn" onClick={() => go('Dictionary', { word: w.s })}>
            {show(w)}
          </button>
          <div>
            <div className="row">
              <b className="red">{w.p}</b>
              <Sound text={w.s} />
            </div>
            <span>{gloss(w.e)}</span>
          </div>
        </div>
        <div className="line" />
        <div>
          <button className="example" onClick={() => go('Dictionary', { word: w.s })}>
            {ex.cn}
          </button>
          <p className="muted">{ex.en}</p>
        </div>
      </div>
      <div className="panel overview">
        <Section title="Your progress">
          <button className="textlink" onClick={() => go('Statistics')}>
            Statistics <I n="ArrowRight" z={15} />
          </button>
        </Section>
        <div className="numbers">
          {[
            ['Layers', 'Words learned', stats.learned.length],
            [
              'Brush',
              'Characters written',
              new Set(
                s.history
                  .filter((e) => e.skill === 'Writing' && e.id?.startsWith('ink:'))
                  .map((e) => e.id)
              ).size,
            ],
            ['Target', 'Retention', pct(stats.retention)],
          ].map(([ic, label, n]) => (
            <div key={label}>
              <span>
                <I n={String(ic)} z={16} />
                {label}
              </span>
              <strong>{n}</strong>
            </div>
          ))}
        </div>
      </div>
      <button className="panel pathlink between" onClick={() => go('Learning Path')}>
        <div>
          <small className="kicker">LEVEL {current.level}</small>
          <h3>{levels[current.level]}</h3>
          <p>
            {unit.filter((l) => s.passed.includes(l.id)).length} of {unit.length} lessons passed
          </p>
        </div>
        <I n="ChevronRight" />
      </button>
      <Activity />
    </div>
  )
}
export function Plan() {
  const { stats, course, s, current, go, study, byId, db, show } = useApp()
  const p = s.profile,
    all =
      course.decks[
        p.goal === 'Travel'
          ? 'Travel & transport'
          : p.goal === 'HSK study' || current.level
          ? hname(Math.min(current.level || 1, 7))
          : 'First 100 words'
      ]
  const weak = stats.weak.map(byId).filter(Boolean) as Entry[],
    due = stats.due.map(byId).filter(Boolean) as Entry[]
  const amount = Math.max(2, Math.min(15, (Math.round(p.minutes / 3) * (weak.length > 5 ? 0.5 : 1)) | 0))
  const ahead = Array.from(new Set([...(current.set || db.words(current.words.join(' '))), ...all]))
    .filter((w) => !s.cards[w.id])
    .slice(0, amount)
  const grammar =
    lessons
      .filter((l) => l.level >= Math.max(current.level, 1) && !s.passed.includes(l.id))
      .sort((a, b) => a.level - b.level)[0] || lessons.at(-1)!
  const weakSkill = skills
    .map((k) => ({ skill: k, value: ratio(s.history.filter((e) => e.skill === k).slice(-20)) }))
    .filter((k) => k.value !== null && k.value < 75)
    .sort((a, b) => a.value! - b.value!)[0]?.skill
  const priority =
    weakSkill === 'Writing'
      ? 4
      : weakSkill === 'Listening'
      ? 5
      : weakSkill === 'Speaking'
      ? 6
      : weakSkill === 'Reading'
      ? 2
      : p.method === 'Writing' || p.goal === 'Read and write'
      ? 4
      : p.method === 'Listening' || p.goal === 'Everyday conversation'
      ? 5
      : 2
  const options: [string, string, string, () => void][] = [
    [
      'BookOpen',
      current.title,
      'Guided lesson and mastery check',
      () => go('Lesson', { lesson: current }),
    ],
    [
      'Layers',
      due.length ? 'Review ' + due.length + ' due cards' : 'Recall practice',
      due.length
        ? 'Scheduled with FSRS'
        : weak.length
        ? 'Revisit weak words'
        : 'Practice your current set',
      () => study(due.length ? due : weak.length ? weak : all.slice(0, amount)),
    ],
    ['Sprout', ahead.length + ' new words', 'Learn in small steps', () => study(ahead)],
    ['ScrollText', grammar.title, 'Grammar in context', () => go('Lesson', { lesson: grammar })],
    [
      'Brush',
      'Write from memory',
      'Watch, trace and recall',
      () => go('Handwriting', { word: show(weak[0] || ahead[0] || all[0])[0] }),
    ],
    [
      'Headphones',
      'Listen closely',
      'Tone discrimination and dictation',
      () => go('Pronunciation', { tab: 1 }),
    ],
    ['Mic', 'Say it aloud', 'Record and compare', () => go('Pronunciation', { tab: 3 })],
    [
      'CircleHelp',
      'Revision quiz',
      'Recognize words from pinyin',
      () => study([...weak, ...ahead, ...all].slice(0, 5), 5, 'Revision'),
    ],
  ]
  return (
    <section className="panel list">
      <Section
        title={p.minutes + ' minute plan'}
        sub={'Level ' + current.level + ' · ' + p.goal + ' · ' + stats.weak.length + ' weak cards'}
      />
      {weakSkill && (
        <p className="notice">Extra {weakSkill.toLowerCase()} practice based on your recent results.</p>
      )}
      {[...(due.length ? [1, 0] : [0, 1]), priority, ...[2, 3, 4, 5, 6].filter((n) => n !== priority), 7]
        .filter((i) => i !== 2 || ahead.length)
        .map((i) => {
          const [icon, title, desc, run] = options[i]
          return (
            <button className="listrow" key={i} onClick={run}>
              <span className="square">
                <I n={icon} />
              </span>
              <div>
                <b>{title}</b>
                <p>{desc}</p>
              </div>
              <I n="ChevronRight" />
            </button>
          )
        })}
    </section>
  )
}
export function Statistics() {
  const { s, stats, byId, course, go } = useApp(),
    h = s.history
  const ids = stats.mastered.map(byId).filter(Boolean) as Entry[]
  const writing = h.filter((e) => e.id?.startsWith('ink:') && e.n === e.ok)
  const skillStats = skills
    .map((k) => [k, ratio(h.filter((e) => e.skill === k))] as const)
    .sort((a, b) => (a[1] ?? 101) - (b[1] ?? 101))
  const counts = Array.from(
    { length: 7 },
    (_, i) =>
      stats.ids.filter((k) =>
        i ? dateKey(s.cards[k].due) === dateKey(offset(i)) : dateKey(s.cards[k].due) <= dateKey()
      ).length
  )
  const metrics = [
    ['Due now', stats.due.length],
    ['New today', stats.today.filter((e) => e.first && e.ok).length],
    ['Words learned', stats.learned.length],
    ['Review retention', pct(stats.retention)],
    ['Study time', Math.floor(stats.total / 60) + ' min'],
    ['Streak', stats.streak + ' days'],
    ['Stable cards', ids.length],
    [
      'Characters mastered',
      new Set(writing.filter((e) => writing.filter((v) => v.id === e.id).length >= 3).map((e) => e.id))
        .size,
    ],
  ]
  return (
    <div className="grid2">
      <div className="panel wide">
        <Section title="Learning overview" />
        <div className="numbers wrap">
          {metrics.map(([k, n]) => (
            <div key={k}>
              <span>{k}</span>
              <strong>{n}</strong>
            </div>
          ))}
        </div>
        <p className="hint">
          Learned means a latest rating of Good or Easy. Stable means 14+ days of stability. Three
          perfect independent writes mark a character as mastered.
        </p>
      </div>
      <div className="panel">
        <Section title="Practice results" sub="Weakest measured skill first" />
        {skillStats.map(([name, v]) => (
          <div className="meter" key={name}>
            <div className="between">
              {name}
              <b>{pct(v)}</b>
            </div>
            <progress value={v || 0} max={100} />
          </div>
        ))}
        <p className="hint">
          Reading includes self-ratings. Writing counts accepted strokes. Speaking reports transcript
          matches only. A dash means no attempts.
        </p>
      </div>
      <div className="panel">
        <Section title="Review forecast" sub="Due over the next seven days" />
        <div className="forecast">
          {counts.map((n, i) => (
            <div key={i}>
              <b>{n}</b>
              <i style={{ height: Math.max(3, (130 * n) / Math.max(1, ...counts)) }} />
              {i ? new Date(offset(i)).toLocaleDateString('en', { weekday: 'short' }) : 'Today'}
            </div>
          ))}
        </div>
      </div>
      <Activity />
      <div className="panel">
        <Section title="HSK 3.0" sub="2025 outline · words learned" />
        {[1, 2, 3, 4, 5, 6, 7].map((n) => {
          const a = course.decks[hname(n)],
            count = a.filter((w) => s.cards[w.id]?.grade >= 3).length
          return (
            <div key={n} className="meter">
              <div className="between">
                {hname(n)}
                <small>
                  {count} / {a.length}
                </small>
              </div>
              <progress value={count} max={a.length} />
            </div>
          )
        })}
      </div>
      <div className="panel">
        <Section title="Needs practice">
          {!!stats.weak.length && (
            <button className="textlink" onClick={() => go('Flashcards', { deck: 'Difficult' })}>
              Review
            </button>
          )}
        </Section>
        {!stats.weak.length && <p className="muted">Difficult words will appear here after reviews.</p>}
        {stats.weak.slice(0, 7).map((k) => byId(k) && <Row key={k} w={byId(k)!} />)}
      </div>
    </div>
  )
}
