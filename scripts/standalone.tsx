import React from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '../ui/App'
createRoot(document.getElementById('root')!).render(<App />)

if ((globalThis as any).__hanziStatic && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'})
      await navigator.serviceWorker.ready
      ;(globalThis as any).__offlineReady = true
      window.dispatchEvent(new Event('hanzi-offline-ready'))
    } catch {
      window.dispatchEvent(new Event('hanzi-offline-error'))
    }
  })
}
