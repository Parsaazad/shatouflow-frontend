import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'
import { applyTheme } from '@/lib/theme'

applyTheme()

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {})
  })
}

// v6.5.2 cache-busting: a long-open tab / installed PWA keeps running the old JS
// bundle after a deploy. Compare the entry bundle with the live index.html and
// reload (only when the user is not typing) as soon as a new build is out.
;(() => {
  const entryOf = (html) => (html.match(/<script[^>]+src="(\/assets\/index-[\w-]+\.js)"/) || [])[1] || ""
  const tag = Array.from(document.scripts).find((s) => /\/assets\/index-[\w-]+\.js$/.test(s.getAttribute("src") || ""))
  const current = tag ? tag.getAttribute("src") : ""
  if (!current) return
  let busy = false
  const check = async () => {
    if (busy || document.visibilityState !== "visible") return
    busy = true
    try {
      const res = await fetch("/index.html", { cache: "no-store" })
      const live = entryOf(await res.text())
      if (live && live !== current) {
        navigator.serviceWorker?.getRegistration?.().then((r) => r?.update()).catch(() => {})
        const el = document.activeElement
        const typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)
        if (!typing) window.location.reload()
      }
    } catch { /* offline */ } finally { busy = false }
  }
  document.addEventListener("visibilitychange", check)
  window.addEventListener("focus", check)
  setInterval(check, 3 * 60 * 1000)
})()

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)
