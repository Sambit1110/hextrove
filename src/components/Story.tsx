import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode } from 'react'
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { MAKES, PROCESS } from '@/data/site'
import { cn } from '@/lib/utils'
import { Moon, Users } from 'lucide-react'
import { Glyph } from './Glyph'
import { Mark } from './Mark'
import { DrawRule, GiantTitle, MagneticButton, Reveal } from './Motion'

/* ------------------------------------------------------------------ loader */

export function Loader() {
  const reduced = useReducedMotion()
  const [pct, setPct] = useState(0)
  const [gone, setGone] = useState(() => {
    try { return sessionStorage.getItem('hx-seen') === '1' } catch { return false }
  })
  useEffect(() => {
    if (gone) return
    if (reduced) { setGone(true); return }
    const start = performance.now()
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 650)
      setPct(Math.round(p * 100))
      if (p < 1) raf = requestAnimationFrame(tick)
      else setTimeout(() => {
        setGone(true)
        try { sessionStorage.setItem('hx-seen', '1') } catch { /* ignore */ }
      }, 120)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [gone, reduced])
  if (gone) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-between bg-soot px-5 text-bone" aria-hidden>
      <span className="ui">Hextrove</span>
      <Mark className="size-12 text-bone" />
      <span className="ui tnum">{pct}%</span>
    </div>
  )
}

/* ------------------------------------------------------------------ chrome */

export interface PageLink { href: string; label: string }

export function Chrome({ section, links, cta }: { section: string; links: PageLink[]; cta: PageLink }) {
  const [menu, setMenu] = useState(false)
  // out of the way while reading down, back as soon as you scroll up
  const [away, setAway] = useState(false)
  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, 'change', (y) => {
    const last = scrollY.getPrevious() ?? 0
    if (Math.abs(y - last) > 2) setAway(y > last && y > 200)
  })
  return (
    <>
      <header className={cn('fixed inset-x-0 top-0 z-40 text-white mix-blend-difference transition-transform duration-300 focus-within:translate-y-0', away && '-translate-y-full')}>
        <div className="grid grid-cols-[1fr_auto] items-center gap-4 px-5 py-4 md:grid-cols-[1fr_auto_1fr]">
          <a href="/" className="ui flex items-center gap-2"><Mark className="size-4" /> Hextrove</a>
          <p className="ui hidden text-center md:block" aria-live="polite">{section}</p>
          <div className="flex items-center justify-end gap-6">
            <nav aria-label="Main" className="hidden gap-6 lg:flex">
              {links.map((l) => <a key={l.href} href={l.href} className="ui whitespace-nowrap hover:underline">{l.label}</a>)}
            </nav>
            <button type="button" onClick={() => setMenu(true)} className="ui lg:hidden">Menu</button>
            <a href={cta.href} className="ui whitespace-nowrap border-b border-current pb-0.5 hover:border-transparent">{cta.label}</a>
          </div>
        </div>
      </header>

      {menu && (
        <div className="fixed inset-0 z-50 flex flex-col bg-soot px-5 py-4 text-bone lg:hidden" role="dialog" aria-modal="true" aria-label="Menu" onKeyDown={(e) => { if (e.key === 'Escape') setMenu(false) }}>
          <div className="flex items-center justify-between">
            <span className="ui flex items-center gap-2"><Mark className="size-4" /> Hextrove</span>
            <button type="button" onClick={() => setMenu(false)} className="ui" autoFocus>Close</button>
          </div>
          <nav className="mb-10 mt-auto flex flex-col gap-3" aria-label="Mobile">
            {[...links, cta].map((l) => <a key={l.href} href={l.href} onClick={() => setMenu(false)} className="serif-giant text-[2.6rem]">{l.label}</a>)}
          </nav>
        </div>
      )}
    </>
  )
}

/* ------------------------------------------------------------------ hero: B&W video, colour under the cursor */

export function Hero() {
  const ref = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const reduced = useReducedMotion()
  const [lit, setLit] = useState(false)
  const [paused, setPaused] = useState(false)
  const touchTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (reduced) { video.current?.pause(); setPaused(true) }
  }, [reduced])

  // the section's page position is measured once per hover, so pointer moves only write styles
  const origin = useRef<{ x: number; y: number } | null>(null)
  const measure = () => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    origin.current = { x: r.left + window.scrollX, y: r.top + window.scrollY }
  }
  const place = (e: RPointerEvent) => {
    const el = ref.current
    if (!el) return
    if (!origin.current) measure()
    const o = origin.current!
    el.style.setProperty('--x', `${e.pageX - o.x}px`)
    el.style.setProperty('--y', `${e.pageY - o.y}px`)
  }

  const togglePlay = () => {
    const v = video.current
    if (!v) return
    if (v.paused) { v.play(); setPaused(false) } else { v.pause(); setPaused(true) }
  }

  const mask = 'radial-gradient(circle at var(--x, 50%) var(--y, 50%), transparent 0, transparent calc(var(--r) * 0.45), #000 var(--r))'
  const grey: CSSProperties = {
    backdropFilter: 'grayscale(1) contrast(1.12) brightness(0.82)',
    WebkitBackdropFilter: 'grayscale(1) contrast(1.12) brightness(0.82)',
    maskImage: mask,
    WebkitMaskImage: mask,
  }

  return (
    <section
      ref={ref}
      data-title="Team rooms"
      onPointerMove={place}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') { measure(); place(e); setLit(true) } }}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') { setLit(false); origin.current = null } }}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse') return
        measure(); place(e); setLit(true)
        window.clearTimeout(touchTimer.current)
        touchTimer.current = window.setTimeout(() => setLit(false), 1800)
      }}
      className="relative h-[100svh] min-h-[620px] overflow-hidden bg-soot text-bone"
      style={{ '--r': lit ? 'clamp(180px, 22vw, 340px)' : '0px', transition: '--r 0.7s cubic-bezier(.2,.7,.2,1)' } as CSSProperties}
    >
      <video
        ref={video}
        className="absolute inset-0 size-full object-cover"
        autoPlay muted loop playsInline preload="auto"
        poster="/media/hero-poster.webp"
        aria-hidden
      >
        <source src="/media/hero-1080.mp4" type="video/mp4" />
      </video>
      <div className="pointer-events-none absolute inset-0" style={grey} />
      <div className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(10,10,9,.55) 0%, rgba(10,10,9,0) 32%, rgba(10,10,9,0) 62%, rgba(10,10,9,.6) 100%)' }} />

      <div className="pointer-events-none absolute inset-x-0 top-[16%] z-10 px-4 text-center md:top-[7.5rem]">
        <h1 className="serif-giant text-[clamp(2.9rem,10vw,9.5rem)]">Finish the<br />hackathon</h1>
        <p className="mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-bone/85 md:text-xl">Hextrove helps your team agree on a plan, splits the work, and keeps everyone’s coding agent in sync. You do the building.</p>
        <div className="pointer-events-auto mt-8 flex flex-wrap justify-center gap-2.5">
          <MagneticButton href="/team/" solid icon={<Users className="size-4" strokeWidth={1.6} />}>Start a team room</MagneticButton>
          <MagneticButton href="#night" icon={<Moon className="size-4" strokeWidth={1.6} />}>See one night</MagneticButton>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-5 z-10 grid grid-cols-3 items-end px-5">
        <span className="ui text-bone/70">For hackathon teams</span>
        <span className="ui pointer-events-none text-center text-bone/70">
          <span className="hidden md:inline">Move your cursor to see colour</span>
          <span className="md:hidden">Touch to see colour</span>
        </span>
        <div className="flex justify-end gap-5">
          <button type="button" onClick={togglePlay} className="ui text-bone/70 hover:text-bone">{paused ? 'Play' : 'Pause'}</button>
          <a href="#night" className="ui hidden text-bone/70 hover:text-bone sm:inline">Scroll</a>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ section label row */

export function SectionRow({ n, a, b, c, dark }: { n: string; a: string; b: string; c: string; dark?: boolean }) {
  return (
    <div className="px-5 pt-10">
      <Reveal y={12} className={cn('ui grid grid-cols-2 md:grid-cols-4', dark ? 'text-bone' : 'text-graphite')}>
        <span className="tnum">{n}</span>
        <span className="hidden md:block">{a}</span>
        <span className={cn('hidden text-right md:block', dark ? 'text-bone/50' : 'text-ash')}>{b}</span>
        <span className={cn('text-right', dark ? 'text-bone/50' : 'text-ash')}>{c}</span>
      </Reveal>
    </div>
  )
}

/* ------------------------------------------------------------------ disciplines */

export function Disciplines() {
  return (
    <section id="disciplines" data-title="What we make" className="bg-bone">
      <SectionRow n="02" a="What we make" b="Desktop and web" c="One standard" />
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 pt-20 text-[#6f6d68] md:grid-cols-4 md:gap-10 md:pt-28">
        {MAKES.map((d, i) => (
          <Reveal key={d.name} delay={i * 0.12} y={50}>
            <Glyph kind={d.glyph} className="mx-auto w-full max-w-[220px]" label={`Line drawing for ${d.name}`} />
          </Reveal>
        ))}
      </div>
      <GiantTitle text="What we make" className="mt-16 px-4 text-[clamp(3rem,11.5vw,11.5rem)] text-graphite" />
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-5 py-16 md:grid-cols-4 md:py-24">
        {MAKES.map((d, i) => (
          <Reveal key={d.name} delay={i * 0.1}>
            <DrawRule className="bg-line" delay={i * 0.1} />
            <p className="serif-giant mt-4 text-2xl text-graphite">{d.name}</p>
            <p className="ui mt-2 text-ash">{d.note}</p>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ process (horizontal scroll on desktop) */

export function Process() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const x = useTransform(p, [0.05, 0.95], ['0%', '-62%'])
  const bar = useTransform(p, [0.05, 0.95], [0, 1])
  return (
    <section id="process" ref={ref} data-title="Process" className="relative bg-soot text-bone lg:h-[320vh]">
      <div className="lg:sticky lg:top-0 lg:flex lg:h-[100svh] lg:flex-col lg:overflow-hidden">
        <SectionRow n="03" a="How it works" b="From your idea" c="To your own app" dark />
        <GiantTitle text="Idea to app" className="mt-12 px-4 text-[clamp(3rem,10vw,10rem)] lg:mt-6" />
        <div className="mt-14 flex-1 overflow-hidden pb-24 lg:mt-10 lg:pb-0">
          <motion.ol style={{ x }} className="hidden h-full items-center gap-6 pb-10 pl-[8vw] lg:flex">
            {PROCESS.map((s, i) => <Step key={s.name} s={s} i={i} wide />)}
          </motion.ol>
          <ol className="grid gap-10 px-5 sm:grid-cols-2 lg:hidden">
            {PROCESS.map((s, i) => <Step key={s.name} s={s} i={i} delay={i * 0.08} />)}
          </ol>
        </div>
        <div className="mx-5 mb-6 hidden h-px bg-bone/15 lg:block">
          <motion.span className="block h-px origin-left bg-bone" style={{ scaleX: bar }} />
        </div>
      </div>
    </section>
  )
}

function Step({ s, i, wide, delay }: { s: (typeof PROCESS)[number]; i: number; wide?: boolean; delay?: number }) {
  const cls = cn('list-none border-t border-bone/25 pt-5', wide && 'w-[38vw] shrink-0 pr-[4vw]')
  const body = (
      <>
      <p className="ui flex justify-between text-bone/50"><span className="tnum">0{i + 1}</span><span>{s.time}</span></p>
      <p className={cn('serif-giant mt-6', wide ? 'text-[clamp(3rem,6vw,6rem)]' : 'text-4xl')}>{s.name}</p>
      <p className={cn('mt-4 font-light leading-relaxed text-bone/75', wide ? 'max-w-md text-xl' : 'max-w-xs')}>{s.text}</p>
      </>
  )
  // the mobile list reveals each step as it scrolls in; the reveal is the <li> itself so the list stays valid
  return delay === undefined ? <li className={cls}>{body}</li> : <Reveal as="li" delay={delay} className={cls}>{body}</Reveal>
}

/* ------------------------------------------------------------------ closing CTA + footer */

export function Footer({ title, cta, links }: { title: ReactNode; cta: PageLink; links: PageLink[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end end'] })
  const scale = useTransform(p, [0, 1], [0.82, 1])
  const opacity = useTransform(p, [0, 0.6], [0.2, 1])
  const markY = useTransform(p, [0, 1], ['40%', '0%'])
  return (
    <footer className="overflow-hidden bg-soot text-bone">
      <div ref={ref} className="border-t border-bone/15 px-5 py-24 text-center md:py-36">
        <motion.h2 style={{ scale, opacity }} className="serif-giant text-[clamp(2.6rem,8vw,7.5rem)]">{title}</motion.h2>
        <a href={cta.href} className="mt-10 inline-flex min-h-12 items-center rounded-full bg-bone px-8 text-[17px] text-soot transition-colors hover:bg-white">{cta.label}</a>
      </div>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-3 border-t border-bone/15 px-5 py-8 text-[15px] text-bone/65">
        {links.map((l) => <a key={l.href} href={l.href} className="hover:text-bone">{l.label}</a>)}
        <span className="md:ml-auto">Photos and footage via Pexels</span>
      </nav>
      <motion.p aria-hidden style={{ y: markY }} className="serif-giant select-none whitespace-nowrap px-2 pb-4 text-center text-[19.5vw] leading-[0.8] text-bone">Hextrove</motion.p>
    </footer>
  )
}

/* ------------------------------------------------------------------ section tracker */

export function useSectionTitle() {
  const [title, setTitle] = useState('')
  useEffect(() => {
    // a thin band 40% down the screen; whichever section crosses it names the page
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          const t = (e.target as HTMLElement).dataset.title!
          setTitle((cur) => (cur === t ? cur : t))
        }
      }
    }, { rootMargin: '-40% 0px -59% 0px' })
    document.querySelectorAll<HTMLElement>('[data-title]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
  return title
}
