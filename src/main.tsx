import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Sin internet: se registra el service worker y se le pasa la lista de archivos ya cargados.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('./sw.js')
      const reg = await navigator.serviceWorker.ready
      const here = location.href.split('#')[0].split('?')[0]
      const urls = [
        here,
        new URL('./index.html', here).href,
        ...performance
          .getEntriesByType('resource')
          .map((r) => r.name)
          .filter((u) => u.startsWith(location.origin)),
      ]
      reg.active?.postMessage({ type: 'precache', urls: [...new Set(urls)] })
    } catch {
      /* sin service worker la app sigue funcionando en línea */
    }
  })
}
