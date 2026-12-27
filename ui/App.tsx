'use client'
import React, { useEffect, useMemo, useState, useRef } from 'react'
import recorded from '../lib/recordings.json'
import { Dictionary, Entry, loadDictionary, script } from '../lib/dictionary'
import { content, levels } from '../lib/course'
import { State, read, persist, summary, dateKey } from '../lib/store'
import { menu, AppContext, I, Page, Params, Context } from './base'
import { Home, Statistics, Plan } from './Home'
import { Path, LessonView, Grammar } from './Path'
import { Cards, Study } from './Cards'
import { Search, Writing, Pronunciation } from './Labs'
import { Settings, Tutor, Preferences } from './Settings'
const icons = [
  'LayoutDashboard',
  'Route',
  'Layers',
  'BookOpen',
  'Brush',
  'Headphones',
  'ScrollText',
  'Sparkles',
  'ChartNoAxesColumn',
  'Settings',
]
export function App({
  Transition = Plain,
}: {
  Transition?: React.ComponentType<{ children: React.ReactNode }>
}) {
  const [ready, setReady] = useState<{ db: Dictionary; s: State }>(),
    [error, fail] = useState('')
  useEffect(() => {
    Promise.all([loadDictionary(), read()])
      .then(([db, s]) => setReady({ db, s }))
      .catch((e) => fail(String(e)))
  }, [])
  return ready ? (
    <Workspace initial={ready.s} db={ready.db} Transition={Transition} />
  ) : (
    <div className="loading">
      <span className="seal">汉</span>
      <h2>{error ? 'Unable to open your library' : 'Opening Hanzi'}</h2>
      {error ? (
        <>
          <p>{error}</p>
          <button className="btn" onClick={() => location.reload()}>
            Try again
          </button>
        </>
      ) : (
        <div className="loader" />
      )}
    </div>
  )
}
function Plain({ children }: { children: React.ReactNode }) {
  return <div className="fade">{children}</div>
}
export function Workspace({
  db,
  initial,
  Transition = Plain,
  first = 'Dashboard',
  params = {},
}: {
  db: Dictionary
  initial: State
  Transition?: React.ComponentType<{ children: React.ReactNode }>
  first?: Page
  params?: Params
}) {
  const [s, set] = useState(initial),
    [page, setPage] = useState<Page>(first),
    [arg, args] = useState<Params>(params),
    [serial, bump] = useState(0),
    [drawer, open] = useState(false),
    [msg, notify] = useState(''),
    [setupModal, setup] = useState(0),
    [status, statusSet] = useState('Saved on this device')
  const course = useMemo(() => content(db), [db]),
    p = s.profile
  const [clock, tick] = useState(0)
  const stats = useMemo(() => summary(s), [s, clock])
  const current =
    course.path.find((l) => l.level >= p.start && !s.passed.includes(l.id)) ||
    course.path[course.path.length - 1]
  const byId = (id: string) => db.byId.get(id) || s.custom.find((w) => w.id === id)
  const show = (w: Entry) => script(w, p.trad)
  const toast = (v: string) => notify(v)
  const audio = useRef<HTMLAudioElement | null>(null)
  const go = (target: Page, a: Params = {}) => {
    setPage(target)
    args(a)
    bump((v) => v + 1)
    open(false)
    window.scrollTo(0, 0)
    audio.current?.pause()
    window.speechSynthesis?.cancel()
  }
  const study = (list: Entry[], mode = 0, deck = 'Review') => {
    if (!list.length) return toast('There are no cards in this queue.')
    go('Study', { queue: list, mode, deck })
  }
  const log: Context['log'] = (e) =>
    set((prev) => ({ ...prev, history: [...prev.history, { ...e, time: Date.now() }] }))
  const sound = (text: string) => {
    audio.current?.pause()
    const recording = recorded[text as keyof typeof recorded]
    if (recording?.mp3) {
      window.speechSynthesis?.cancel()
      const clip = (audio.current = new Audio('data:audio/mpeg;base64,' + recording.mp3))
      clip.playbackRate = p.speed
      clip.play().catch(() => toast('Playback unavailable. Tap the audio button to try again.'))
      return
    }
    if (!window.speechSynthesis) return toast('Speech playback is unavailable in this browser.')
    const synth = window.speechSynthesis
    synth.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    const voices = synth.getVoices().filter((v) => /^zh[-_](CN|Hans|TW)|^cmn/i.test(v.lang))
    const voice =
      voices.find((v) => /CN/.test(v.lang) && v.localService) ||
      voices.find((v) => /CN/.test(v.lang)) ||
      voices[0]
    if (!voice && synth.getVoices().length)
      return toast('Install a Mandarin voice in your device’s speech settings.')
    if (voice) utter.voice = voice
    utter.lang = voice?.lang || 'zh-CN'
    utter.rate = p.speed
    utter.onerror = (e) => {
      if (!['canceled', 'interrupted'].includes(e.error))
        toast('Cannot play Mandarin. Check your device’s speech settings.')
    }
    synth.speak(utter)
  }
  const add = (w: Entry, list = 'My words') => {
    const ids = s.lists[list] || [],
      exists = ids.includes(w.id)
    set((prev) => ({
      ...prev,
      lists: { ...prev.lists, [list]: exists ? ids.filter((k) => k !== w.id) : ids.concat(w.id) },
    }))
    toast((exists ? 'Removed from ' : 'Saved to ') + list)
  }
  useEffect(() => {
    let id: number
    const build = () => {
      db.build(1800)
      if (!db.indexed) id = window.setTimeout(build, 20)
    }
    id = window.setTimeout(build, 500)
    return () => window.clearTimeout(id)
  }, [db])
  useEffect(() => {
    window.speechSynthesis?.getVoices()
    const handle = setInterval(() => tick((v) => v + 1), 30000)
    return () => clearInterval(handle)
  }, [])
  useEffect(() => {
    let active = true
    persist(s)
      .then(() => {
        if (active) statusSet('Saved on this device')
      })
      .catch(() => {
        statusSet('Save failed · export backup')
        notify('Unable to save. Export a backup in Settings.')
      })
    return () => {
      active = false
    }
  }, [s])
  useEffect(() => {
    if (!msg) return
    const id = setTimeout(() => notify(''), 3500)
    return () => clearTimeout(id)
  }, [msg])
  useEffect(() => {
    if (
      !['Study', 'Lesson', 'Handwriting', 'Pronunciation', 'Grammar', 'AI Tutor', 'Dictionary'].includes(
        page
      )
    )
      return
    let last = Date.now(),
      touch = last
    const interact = () => {
      touch = Date.now()
    }
    const flush = () => {
      const now = Date.now(),
        n = Math.floor((now - last) / 1000)
      if (n > 0 && now - touch < 90000 && n <= 20) {
        const key = dateKey()
        set((v) => ({ ...v, seconds: { ...v.seconds, [key]: (v.seconds[key] || 0) + n } }))
      }
      last = now
    }
    const iv = setInterval(() => {
      if (document.hidden) last = Date.now()
      else flush()
    }, 10000)
    const visibility = () => {
      if (document.hidden) flush()
      else last = touch = Date.now()
    }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pointerdown', interact)
    window.addEventListener('keydown', interact)
    return () => {
      clearInterval(iv)
      if (!document.hidden) flush()
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pointerdown', interact)
      window.removeEventListener('keydown', interact)
    }
  }, [page])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (document.querySelector('.overlay')) return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        go('Dictionary')
      }
      if (e.key === 'Escape') {
        if (drawer) open(false)
        else if (page === 'Study') go('Flashcards')
        else if (page === 'Lesson') go('Learning Path')
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const ctx: Context = {
    db,
    course,
    s,
    set,
    stats,
    go,
    page,
    arg,
    toast,
    sound,
    add,
    log,
    current,
    show,
    byId,
    setup: (plan) => setup(plan ? 2 : 1),
    study,
    saveStatus: status,
  }
  const Screen = {
    Dashboard: Home,
    'Learning Path': Path,
    Flashcards: Cards,
    Dictionary: Search,
    Handwriting: Writing,
    Pronunciation,
    Grammar,
    'AI Tutor': Tutor,
    Statistics,
    Settings,
    Plan,
    Lesson: LessonView,
    Study,
  }[page]
  const focused = page === 'Study' || page === 'Lesson'
  const index = menu.indexOf(page as any)
  return (
    <AppContext.Provider value={ctx}>
      <div
        className={
          'shell ' +
          (p.dark ? 'dark ' : '') +
          (!p.motion ? 'reduce ' : '') +
          (focused ? 'focus ' : '') +
          (drawer ? 'drawer' : '')
        }
      >
        {!focused && (
          <>
            <button aria-label="Close navigation" className="scrim" onClick={() => open(false)} />
            <aside>
              <button className="brand" onClick={() => go('Dashboard')}>
                <span className="seal">汉</span>
                <span>
                  <small>PROJECT</small>Hanzi
                </span>
              </button>
              <nav>
                {menu.map((item, i) => (
                  <React.Fragment key={item}>
                    {[0, 4, 8].includes(i) && (
                      <small className="navlabel">
                        {i === 0 ? 'Learn' : i === 4 ? 'Practice' : 'Personal'}
                      </small>
                    )}
                    <button className={i === index ? 'active' : ''} onClick={() => go(item)}>
                      <I n={icons[i]} />
                      {item}
                      {i === 2 && !!stats.due.length && (
                        <small className="badge">{stats.due.length}</small>
                      )}
                    </button>
                  </React.Fragment>
                ))}
              </nav>
              <button className="profile" onClick={() => ctx.setup()}>
                <span className="avatar">{p.name.slice(0, 1).toUpperCase() || '学'}</span>
                <span>
                  <b>{p.name || 'Learner'}</b>
                  <small>{levels[current.level]}</small>
                </span>
                <I n="ChevronDown" z={16} />
              </button>
            </aside>
          </>
        )}
        <main>
          <div className="frame">
            {!focused && (
              <header>
                <button
                  aria-label="Open navigation"
                  className="circle mobile"
                  onClick={() => open(true)}
                >
                  <I n="Menu" />
                </button>
                <div className="title">
                  {page === 'Dashboard' ? (
                    <>
                      <h1>
                        <span className="cn">你好</span>, {p.name || 'friend'}
                        <span className="red">.</span>
                      </h1>
                      <p>
                        {new Date().toLocaleDateString('en-US', {
                          weekday: 'long',
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </>
                  ) : (
                    <h1>{page === 'Plan' ? 'Daily session' : page}</h1>
                  )}
                </div>
                <div className="row tools">
                  <button
                    className="searchbar"
                    aria-label="Search dictionary"
                    onClick={() => go('Dictionary')}
                  >
                    <I n="Search" z={17} />
                    <span>Search dictionary</span>
                    <kbd>⌘ K</kbd>
                  </button>
                  <button className="streak" onClick={() => go('Statistics')} title="Study streak">
                    <I n="Flame" z={20} />
                    <b>{stats.streak}</b>
                    <span>day{stats.streak === 1 ? '' : 's'}</span>
                  </button>
                  <button
                    className="circle theme"
                    title="Switch theme"
                    aria-label="Switch theme"
                    onClick={() => set((v) => ({ ...v, profile: { ...v.profile, dark: !p.dark } }))}
                  >
                    <I n={p.dark ? 'Sun' : 'Moon'} />
                  </button>
                </div>
              </header>
            )}
            <Transition key={serial}>
              <Screen />
            </Transition>
          </div>
        </main>
        {!focused&&<div className="phone-tabs" role="navigation" aria-label="Quick navigation">
          {([['Dashboard','Home','House'],['Learning Path','Path','Route'],['Flashcards','Cards','Layers'],['Dictionary','Search','Search']] as const).map(([to,label,icon])=>
            <button key={to} aria-current={page===to?'page':undefined} onClick={()=>go(to)}><I n={icon} z={21}/>{label}</button>
          )}
          <button onClick={()=>open(true)} aria-expanded={drawer}><I n="Menu" z={21}/>More</button>
        </div>}
        {setupModal > 0 && <Preferences close={() => setup(0)} plan={setupModal === 2} />}
        {!!msg && (
          <div className="toast" role="status">
            {msg}
          </div>
        )}
        {status.startsWith('Save failed') && <div className="errorstrip">{status}</div>}
      </div>
    </AppContext.Provider>
  )
}
