import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { parseHTML } from 'linkedom'
// In-process DOM harness for the single-file distribution. No browser or network.
const { document, window } = parseHTML('<!DOCTYPE html><html><body><div id="root"></div></body></html>')
const saved = new Map()
Object.assign(globalThis, {
  document,
  window,
  location: { protocol: 'file:', href: 'file:///Hanzi.html' },
  localStorage: { getItem: (k) => saved.get(k), setItem: (k, v) => saved.set(k, v) },
})
window.scrollTo = () => {}
const input = readFileSync(process.argv[2] || 'Hanzi.html', 'utf8')
const source = input.slice(input.indexOf('<script>') + 8).split('</script>')[0]
const ready = (ms = 50) => new Promise((resolve) => setTimeout(resolve, ms))
const text = () => document.body.textContent
async function expect(label) {
  for (let i = 0; i < 90; i++) {
    if (text().includes(label)) return
    await ready()
  }
  throw Error('Missing ' + label + ' in ' + text().slice(0, 500))
}
async function click(name) {
  const b = Array.from(document.querySelectorAll('button')).find(
    (b) => b.getAttribute('aria-label') === name || b.textContent.trim().startsWith(name)
  )
  assert.ok(b, 'Button ' + name + ' not found in ' + text().slice(0, 400))
  b.click()
  await ready(110)
}
try {
  new Function(source)()
  await expect('The four tones')
  await click('Flashcards')
  await click('First 100 words')
  await click('Study 5')
  await click('Show answer')
  await expect('hello; hi')
  await click('Good')
  await click('End')
  await click('Statistics')
  await expect('Words learned1')
  await click('Learning Path')
  await click('01')
  await click('Check understanding')
  await expect('rising tone')
  await click('má')
  await expect('Correct')
  await click('Learning Path')
  await click('Dictionary')
  await expect('hello; hi')
  await click('Add to My words')
  await click('Handwriting')
  await expect('Watch the strokes')
  await click('Trace')
  await expect('Trace the outline')
  await click('Recall')
  await expect('Write from memory')
  await click('Pronunciation')
  await click('Listening')
  await click('Tone 1')
  await expect('Next exercise')
  await click('Grammar')
  await expect('Counting things')
  await click('Settings')
  await expect('Download backup')
  await click('Dashboard')
  await click('Switch theme')
  assert.equal(document.querySelector('.shell').classList.contains('dark'), true)
  const last = JSON.parse(saved.get('project-hanzi-v1'))
  assert.equal(Object.keys(last.cards).length, 1)
  assert.equal(last.lists['My words'].length, 1)
  console.log(
    'PASS · offline React navigation, card rating, lesson quiz, dictionary save, writing stages, tone quiz, theme and storage fallback'
  )
  process.exit(0)
} catch (e) {
  console.error(e.message.slice(0, 900), e.stack?.slice(-850))
  process.exit(1)
}
