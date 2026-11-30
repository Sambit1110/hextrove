import { useEffect } from 'react'
import { MotionConfig } from 'motion/react'
import { Chrome, Disciplines, Footer, Hero, Loader, Manifesto, Process, useSectionTitle } from '@/components/Story'
import { Statement } from '@/components/Statement'
import { Apps } from '@/components/Apps'
import { Ideas } from '@/components/Ideas'
import { Commission } from '@/components/Commission'
import { Students } from '@/components/Students'

/**
 * Links like hextrove.pages.dev/#students: the browser looks for the section before React has
 * built it, finds nothing and stays at the top. Once the page and fonts are ready, go there
 * ourselves, then check once more after late layout shifts (images, the intro loader).
 */
function useLinkedSection() {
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

function Page() {
  const title = useSectionTitle()
  useLinkedSection()
  return (
    <div id="top">
      <a href="#apps" className="ui sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-12 focus:z-50 focus:bg-soot focus:px-4 focus:py-3 focus:text-bone">
        Skip to the apps
      </a>
      <Loader />
      <Chrome section={title} />
      <main>
        <Hero />
        <Statement />
        <Manifesto />
        <Disciplines />
        <Apps />
        <Ideas />
        <Process />
        <Commission />
        <Students />
      </main>
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <Page />
    </MotionConfig>
  )
}
