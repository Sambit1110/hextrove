import { useEffect } from 'react'

/**
 * Links like hextrove.pages.dev/more/#students: the browser looks for the section before React has
 * built it, finds nothing and stays at the top. Once the page and fonts are ready, go there
 * ourselves, then check once more after late layout shifts (images, the intro loader).
 */
export function useLinkedSection() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (!id) return
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    const go = () => document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' })
    const timers: number[] = []
    void document.fonts.ready.then(() => {
      go()
      timers.push(window.setTimeout(go, 400), window.setTimeout(go, 1100))
    })
    // stop correcting once the visitor starts scrolling on their own
    const stop = () => timers.forEach(clearTimeout)
    window.addEventListener('wheel', stop, { once: true, passive: true })
    window.addEventListener('touchstart', stop, { once: true, passive: true })
    window.addEventListener('keydown', stop, { once: true })
    return () => {
      stop()
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
      window.removeEventListener('keydown', stop)
    }
  }, [])
}
