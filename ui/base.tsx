import React, { useContext, createContext, useState, useEffect } from 'react'
import icons from './icons.json'
import { Entry, Dictionary, script } from '../lib/dictionary'
import { Lesson, content } from '../lib/course'
import { State, Event, summary } from '../lib/store'
export const menu = [
  'Dashboard',
  'Learning Path',
  'Flashcards',
  'Dictionary',
  'Handwriting',
  'Pronunciation',
  'Grammar',
  'AI Tutor',
  'Statistics',
  'Settings',
] as const
export type Page = (typeof menu)[number] | 'Lesson' | 'Study' | 'Plan'
export type Params = {
  word?: string
  deck?: string
  lesson?: Lesson
  queue?: Entry[]
  mode?: number
  tab?: number
  focus?: boolean
}
export type Context = {
  db: Dictionary
  course: ReturnType<typeof content>
  s: State
  set: React.Dispatch<React.SetStateAction<State>>
  stats: ReturnType<typeof summary>
  go: (page: Page, arg?: Params) => void
  page: Page
  arg: Params
  toast: (s: string) => void
  sound: (w: string) => void
  add: (w: Entry, list?: string) => void
  log: (e: Omit<Event, 'time'>) => void
  current: Lesson
  show: (w: Entry) => string
  byId: (id: string) => Entry | undefined
  setup: (plan?: boolean) => void
  study: (list: Entry[], mode?: number, name?: string) => void
  saveStatus: string
}
export const AppContext = createContext<Context>(null!)
export const useApp = () => useContext(AppContext)
export function I({ n, z = 19 }: { n: string; z?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={z}
      height={z}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {((icons as any)[n] || []).map(([type, props]: any, i: number) =>
        React.createElement(type, { ...props, key: i })
      )}
    </svg>
  )
}
export const Sound = ({ text }: { text: string }) => {
  const { sound } = useApp()
  return (
    <button
      className="circle sound"
      aria-label={'Listen to ' + text}
      title="Play Mandarin audio"
      onClick={(e) => {
        e.stopPropagation()
        sound(text)
      }}
    >
      <I n="Volume2" z={18} />
    </button>
  )
}
export function Save({ w }: { w: Entry }) {
  const { s, add } = useApp(),
    saved = s.lists['My words'].includes(w.id)
  return (
    <button
      className={'circle ' + (saved ? 'red' : '')}
      title={saved ? 'Remove from My words' : 'Add to My words'}
      aria-label={saved ? 'Remove from My words' : 'Add to My words'}
      onClick={() => add(w)}
    >
      <I n={saved ? 'Check' : 'Plus'} />
    </button>
  )
}
export function Section({
  title,
  sub,
  children,
}: {
  title: string
  sub?: string
  children?: React.ReactNode
}) {
  return (
    <div className="between sect">
      <div>
        <h2>{title}</h2>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {children}
    </div>
  )
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: React.ReactNode
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [close])
  return (
    <div
      className="overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section className="panel modal" role="dialog" aria-label={title} aria-modal>
        <Section title={title}>
          <button className="circle" aria-label="Close" onClick={close}>
            <I n="X" />
          </button>
        </Section>
        {children}
      </section>
    </div>
  )
}
export function Ring({
  value,
  children,
  size = 130,
}: {
  value: number
  children: React.ReactNode
  size?: number
}) {
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" aria-hidden>
        <circle cx="60" cy="60" r="53" fill="none" stroke="var(--soft)" strokeWidth="8" />
        <circle
          cx="60"
          cy="60"
          r="53"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="8"
          transform="rotate(-90 60 60)"
          pathLength="100"
          strokeDasharray={Math.max(0.5, Math.min(100, value)) + ' 100'}
          strokeLinecap="round"
        />
      </svg>
      <div>{children}</div>
    </div>
  )
}
export function Row({ w }: { w: Entry }) {
  const { show, go } = useApp()
  return (
    <div className="wordrow">
      <button onClick={() => go('Dictionary', { word: w.s })}>
        <span className="cn">{show(w)}</span>
        <span className="red">{w.p}</span>
        <span>{w.e.split(' • ')[0]}</span>
      </button>
      <Sound text={w.s} />
      <Save w={w} />
    </div>
  )
}
export function shuffle<T>(list: T[]) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const pct = (n: number | null) => (n === null ? '—' : n + '%')
export function download(name: string, data: BlobPart, type = 'application/json') {
  const bridge=(globalThis as any).webkit?.messageHandlers?.saveFile
  if(bridge){
    const reader=new FileReader()
    reader.onload=()=>bridge.postMessage({name, payload:String(reader.result).split(',')[1]})
    reader.readAsDataURL(new Blob([data],{type}))
    return
  }
  const url = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement('a')
  a.download = name
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
