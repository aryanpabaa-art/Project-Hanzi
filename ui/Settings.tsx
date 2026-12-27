import React, { useState, useEffect } from 'react'
import { I, Modal, Section, Row, download, useApp } from './base'
import { levels } from '../lib/course'
import { validate, Profile } from '../lib/store'
import { Entry } from '../lib/dictionary'
export function Preferences({ close, plan }: { close: () => void; plan: boolean }) {
  const { s, set, go } = useApp(),
    [p, save] = useState({ ...s.profile })
  const update = (k: keyof Profile, val: any) => save({ ...p, [k]: val })
  return (
    <Modal title={s.profile.setup ? 'Learning preferences' : 'Make Hanzi yours'} close={close}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          set((v) => ({ ...v, profile: { ...p, setup: true, name: p.name.trim() || 'Learner' } }))
          close()
          if (plan) go('Plan')
        }}
      >
        <label>
          First name
          <input maxLength={28} value={p.name} onChange={(e) => update('name', e.target.value)} />
        </label>
        <label>
          Starting proficiency
          <select value={p.start} onChange={(e) => update('start', +e.target.value)}>
            {levels.map((v, i) => (
              <option key={v} value={i}>
                {i} · {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Daily study time
          <select value={p.minutes} onChange={(e) => update('minutes', +e.target.value)}>
            {[5, 10, 15, 20, 30, 45, 60].map((n) => (
              <option key={n} value={n}>
                {n} minutes
              </option>
            ))}
          </select>
        </label>
        <label>
          Goal
          <select value={p.goal} onChange={(e) => update('goal', e.target.value)}>
            {['Everyday conversation', 'HSK study', 'Read and write', 'Travel'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Character display
          <select value={Number(p.trad)} onChange={(e) => update('trad', !!+e.target.value)}>
            <option value="0">Simplified · 汉字</option>
            <option value="1">Traditional · 漢字</option>
          </select>
        </label>
        <label>
          Preferred practice
          <select value={p.method} onChange={(e) => update('method', e.target.value)}>
            {['Balanced', 'Flashcards', 'Writing', 'Listening'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <button className="btn">
          {plan ? 'Build my session' : 'Save preferences'}
          <I n="ArrowRight" />
        </button>
      </form>
    </Modal>
  )
}
let access = ''
function standalone() {
  return Boolean((globalThis as any).__hanziStatic) || (typeof location !== 'undefined' && location.protocol === 'file:')
}
async function request(path: string, body?: any, method?: string) {
  if (standalone())
    throw Error(
      'This needs the local server. Open the full app using the launcher in the source folder.'
    )
  const r = await fetch('/api/' + path, {
    method: method || (body ? 'POST' : 'GET'),
    headers: {
      'Content-Type': 'application/json',
      ...(access ? { Authorization: 'Bearer ' + access } : {}),
    },
    body: body && JSON.stringify(body),
    cache: 'no-store',
  })
  if (!r.ok)
    throw Error(
      r.status === 401
        ? 'Enter the server access token in Settings.'
        : (await r.json().catch(() => ({}))).detail || 'Server unavailable. Check the backend.'
    )
  return r.json()
}
function InstallStatus() {
  const [ready, setReady]=useState((globalThis as any).__offlineReady ? 'Ready for offline study' : 'Preparing offline lessons…')
  useEffect(()=>{
    const ok=()=>setReady('Ready for offline study')
    const error=()=>setReady('Offline storage unavailable. Stay connected and reopen to try again.')
    window.addEventListener('hanzi-offline-ready',ok)
    window.addEventListener('hanzi-offline-error',error)
    if(!('serviceWorker' in navigator))error()
    else navigator.serviceWorker.ready.then(ok).catch(error)
    return()=>{window.removeEventListener('hanzi-offline-ready',ok);window.removeEventListener('hanzi-offline-error',error)}
  },[])
  return <section className="panel stack"><Section title="Hanzi on your devices" sub={ready}/>
    <p>On iPhone or iPad, open this page in Safari and choose Share → Add to Home Screen. On Mac, choose File → Add to Dock in Safari.</p>
    <p>To switch devices, download a backup, save it in iCloud Drive and restore the same file on your other device. Restoring replaces the progress there.</p>
  </section>
}
export function Settings() {
  const { s, set, setup, saveStatus, toast } = useApp(),
    p = s.profile
  const change = (v: Partial<Profile>) =>
    set((prev) => ({ ...prev, profile: { ...prev.profile, ...v } }))
  const [token, type] = useState(access),
    [busy, wait] = useState(false),
    [licenses, display] = useState('')
  const [server, info] = useState('')
  function restore(data: unknown) {
    const result = validate(data)
    if (confirm('Replace learning progress on this device with this backup?')) {
      set(result)
      toast('Progress restored.')
    }
  }
  async function sync(action: string) {
    wait(true)
    access = token
    try {
      if (action === 'connect') {
        const data = await request('status')
        info('Connected · ' + (data.providers.join(', ') || 'no AI providers configured'))
      } else if (action === 'save') {
        if (confirm('Replace your private server backup with the current device’s data?')) {
          await request('backup', { state: s }, 'PUT')
          toast('Server backup saved.')
        }
      } else restore((await request('backup')).state)
    } catch (e) {
      info(String(e))
    } finally {
      wait(false)
    }
  }
  async function showLicenses() {
    try {
      display((globalThis as any).__licenses || (await (await fetch('./notices.txt')).text()))
    } catch {
      toast('License file unavailable.')
    }
  }
  return (
    <div className="grid2">
      {(globalThis as any).__hanziStatic && <InstallStatus/>}
      <section className="panel stack">
        <Section
          title="Your study plan"
          sub={'Level ' + p.start + ' · ' + p.minutes + ' minutes daily'}
        />
        <p>
          {p.goal} · {p.method} · {p.trad ? 'Traditional' : 'Simplified'}
        </p>
        <button className="outline" onClick={() => setup()}>
          Edit preferences
        </button>
        <label>
          FSRS target retention
          <select value={p.retention} onChange={(e) => change({ retention: +e.target.value })}>
            {[0.8, 0.85, 0.9, 0.95, 0.97].map((n) => (
              <option key={n} value={n}>
                {Math.round(n * 100)}%
              </option>
            ))}
          </select>
        </label>
        <p className="hint">
          Higher targets shorten review intervals. Changes apply on the next rating.
        </p>
        <label className="between">
          Dark mode
          <input type="checkbox" checked={p.dark} onChange={(e) => change({ dark: e.target.checked })} />
        </label>
        <label className="between">
          Reduce motion
          <input
            type="checkbox"
            checked={!p.motion}
            onChange={(e) => change({ motion: !e.target.checked })}
          />
        </label>
      </section>
      <section className="panel stack">
        <Section title="Progress & backups" sub={saveStatus} />
        <p>
          Save a copy before changing browsers or moving the offline file. Backups include your personal
          cards, history, schedule and tutor chat.
        </p>
        <button className="btn" onClick={() => download('hanzi-backup.json', JSON.stringify(s))}>
          <I n="Download" />
          Download backup
        </button>
        <label>
          Restore JSON backup
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f)
                try {
                  restore(JSON.parse(await f.text()))
                } catch (e) {
                  toast(String(e))
                }
            }}
          />
        </label>
        <p className="hint">
          For card imports, open Flashcards → Import. Use ⌘/Ctrl + K for dictionary search.
        </p>
      </section>
      <section className="panel stack">
        <Section title="Private server" />
        {standalone() ? (
          <p>
            Progress stays on this device. Launch the Next.js app from the source package for private
            server backups and AI tutoring.
          </p>
        ) : (
          <>
            <p>
              Enter the server access token from your installation. Provider keys stay on the backend.
              Connection lasts until this page reloads.
            </p>
            <input
              type="password"
              autoComplete="off"
              aria-label="Server access token"
              placeholder="Access token"
              value={token}
              onChange={(e) => type(e.target.value)}
            />
            <div className="actions start">
              {['connect', 'save', 'restore'].map((action, i) => (
                <button disabled={busy} className="outline" key={action} onClick={() => sync(action)}>
                  {['Connect', 'Back up', 'Restore'][i]}
                </button>
              ))}
            </div>
            <p role="status">{server}</p>
          </>
        )}
      </section>
      <section className="panel stack sources">
        <Section title="Data & credits" />
        <p>
          <a href="https://cc-cedict.org" target="_blank" rel="noreferrer">
            CC-CEDICT
          </a>{' '}
          · CC BY-SA 4.0. HSK 3.0 (2025) transcription from{' '}
          <a href="https://chinese-typing-practice.com/data/">chinese-typing-practice.com/data/</a> · CC
          BY 4.0. Levels 7–9 share a list. Individual word senses can differ between exams and
          dictionaries.
        </p>
        <p>
          Hanzi Writer · Make Me a Hanzi, LGPL 3+ and Arphic Public License. FrequencyWords 2018, CC
          BY-SA 4.0. Selected words use AISHELL-3 recordings. Other audio uses your device’s Mandarin
          voice. Sentence examples include Tatoeba contributors (CC BY 2.0 France). Lesson examples are
          in simplified Chinese.
        </p>
        <button className="outline" onClick={showLicenses}>
          Credits and licenses
        </button>
      </section>
      {licenses && (
        <Modal title="Credits and licenses" close={() => display('')}>
          <pre>{licenses}</pre>
        </Modal>
      )}
    </div>
  )
}
export function Tutor() {
  const { s, set, db, current, stats, byId, toast, go } = useApp()
  const [providers, available] = useState<string[]>([]),
    [provider, choose] = useState(''),
    [q, type] = useState(''),
    [busy, wait] = useState(false),
    [error, fail] = useState('')
  useEffect(() => {
    request('status')
      .then((v) => {
        available(v.providers)
        choose(v.providers[0] || '')
        if (!v.providers.length) fail('Configure a provider on the server first.')
      })
      .catch((e) => fail(String(e)))
  }, [])
  async function send() {
    if (!q.trim() || !provider || busy) return
    wait(true)
    fail('')
    const messages = [...s.conversation, { role: 'user', content: q.trim() }]
    try {
      const r = await request('tutor', {
        messages: messages.slice(-12),
        provider,
        level: current.level,
        goal: s.profile.goal,
        script: s.profile.trad ? 'traditional' : 'simplified',
        weak: stats.weak
          .slice(0, 10)
          .map((k) => byId(k)?.s)
          .filter(Boolean),
        lessons: s.passed.length,
      })
      set((v) => ({ ...v, conversation: [...messages, { role: 'assistant', content: r.reply }] }))
      type('')
    } catch (e) {
      fail(String(e))
    } finally {
      wait(false)
    }
  }
  function extract(text: string) {
    const found = new Set<Entry>()
    for (const part of text.match(/[\u3400-\u9fff]+/g) || [])
      for (let i = 0; i < part.length && found.size < 15; ) {
        let n = Math.min(6, part.length - i)
        while (n > 1 && !db.pick(part.slice(i, i + n))) n--
        const w = db.pick(part.slice(i, i + n))
        if (w) found.add(w)
        i += n
      }
    return Array.from(found)
  }
  return (
    <div className="panel stack">
      <Section
        title="Mandarin tutor"
        sub={'Level ' + current.level + ' · ' + stats.weak.length + ' weak cards'}
      >
        {providers.length > 0 && (
          <select aria-label="AI provider" value={provider} onChange={(e) => choose(e.target.value)}>
            {providers.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        )}
      </Section>
      {error && (
        <div className="notice">
          {error}{' '}
          <button className="textlink" onClick={() => go('Settings')}>
            Settings
          </button>
        </div>
      )}
      <p>
        Sending shares up to 12 messages, level, goal, script, lesson count and up to ten difficult words
        with the configured provider. Check generated explanations against the dictionary.
      </p>
      {s.conversation.map((m, i) => (
        <div key={i} className={'chat ' + m.role}>
          <b>{m.role === 'user' ? 'You' : 'Tutor'}</b>
          <p>{m.content}</p>
          {m.role === 'assistant' && (
            <details>
              <summary>Save dictionary words</summary>
              {extract(m.content).map((w) => (
                <Row key={w.id} w={w} />
              ))}
            </details>
          )}
        </div>
      ))}
      {provider && (
        <>
          <div className="chips">
            {[
              'Explain 的 with examples',
              'Start a short conversation',
              'Quiz me on weak words',
              'Explain the radical in 好',
              'Compare 二 and 两',
              'Correct my sentence: ',
            ].map((v) => (
              <button key={v} onClick={() => type(v)}>
                {v}
              </button>
            ))}
          </div>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <input
              aria-label="Ask the tutor"
              maxLength={3000}
              value={q}
              onChange={(e) => type(e.target.value)}
              placeholder="Ask about Mandarin…"
            />
            <button disabled={busy || !q.trim()} className="btn">
              {busy ? 'Waiting…' : 'Send'}
              <I n="Send" />
            </button>
          </form>
        </>
      )}
      {!!s.conversation.length && (
        <button
          disabled={busy}
          className="textlink"
          onClick={() => {
            if (confirm('Clear this conversation?')) set({ ...s, conversation: [] })
          }}
        >
          Clear conversation
        </button>
      )}
    </div>
  )
}
