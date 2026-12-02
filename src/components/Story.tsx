import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react'
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react'
import { INDEX, MAKES, PROCESS } from '@/data/site'
import { cn } from '@/lib/utils'
import { ArrowDownToLine, Lightbulb } from 'lucide-react'
import { focusIdeaForm } from './Ideas'
import { Glyph } from './Glyph'
import { DrawRule, GiantTitle, MagneticButton, Reveal, ScrubWord } from './Motion'

/** Hextrove mark: an outlined hexagon holding a solid one, the "trove" inside the "hex". */
function Mark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M16 2.5 L27.7 9.25 V22.75 L16 29.5 L4.3 22.75 V9.25 Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M16 10.5 L20.8 13.25 V18.75 L16 21.5 L11.2 18.75 V13.25 Z" fill="currentColor" />
    </svg>
  )
}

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

export function Chrome({ section }: { section: string }) {
  const [menu, setMenu] = useState(false)
  const [compact, setCompact] = useState(false)
  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, 'change', (v) => setCompact(v > window.innerHeight * 0.6))

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 text-white mix-blend-difference">
        <div className="grid grid-cols-[1fr_auto] items-start gap-4 px-5 py-4 md:grid-cols-[1fr_1.4fr_1fr_1fr_auto]">
          <a href="#top" className="ui flex items-center gap-2"><Mark className="size-4" /> Hextrove</a>
          <nav aria-label="Capabilities" className="hidden gap-8 whitespace-nowrap md:flex">
            {INDEX.map((g, i) => (
              <a key={g.label} href={g.href} className="ui group grid grid-cols-[1.6rem_auto]">
                <span className="opacity-60 tnum">0{i + 1}</span>
                <span>
                  <span className="group-hover:underline">{g.label}</span>
                  <span className={cn('mt-0.5 block pl-3 transition-opacity duration-300', compact ? 'opacity-0 group-hover:opacity-60' : 'opacity-60')}>
                    {g.items.map((it) => <span key={it} className="block">{it}</span>)}
                  </span>
                </span>
              </a>
            ))}
          </nav>
          <p className="ui hidden text-center md:block" aria-live="polite">{section}</p>
          <nav aria-label="Main" className="hidden justify-end gap-5 xl:flex">
            <a href="#apps" className="ui hover:underline">Download</a>
            <a href="#ideas" className="ui hover:underline">Ideas</a>
            <a href="#commission" className="ui hover:underline">Commission</a>
            <a href="#students" className="ui hover:underline">Students</a>
          </nav>
          <div className="flex items-center justify-end gap-5">
            <button type="button" onClick={() => setMenu(true)} className="ui md:hidden">Menu</button>
            <button type="button" onClick={focusIdeaForm} className="ui whitespace-nowrap border-b border-current pb-0.5 hover:border-transparent">Suggest an idea</button>
          </div>
        </div>
      </header>

      {menu && (
        <div className="fixed inset-0 z-50 flex flex-col bg-soot px-5 py-4 text-bone md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="flex items-center justify-between">
            <span className="ui flex items-center gap-2"><Mark className="size-4" /> Hextrove</span>
            <button type="button" onClick={() => setMenu(false)} className="ui" autoFocus>Close</button>
          </div>
          <nav className="mb-10 mt-auto flex flex-col gap-2" aria-label="Mobile">
            {[['#top', 'Hextrove'], ['#apps', 'Get the apps'], ['#ideas', 'Ideas'], ['#process', 'How it works'], ['#commission', 'Commission'], ['#students', 'Students']].map(([href, label]) => (
              <a key={href} href={href} onClick={() => setMenu(false)} className="serif-giant text-5xl">{label}</a>
            ))}
            <button type="button" onClick={() => { setMenu(false); focusIdeaForm() }} className="ui mt-8 self-start border-b border-bone pb-0.5">Suggest an idea</button>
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
      data-title="Studio"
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
        <h1 className="serif-giant text-[clamp(2.8rem,8vw,7.5rem)]">Software<br className="md:hidden" /> you own</h1>
        <p className="ui mx-auto mt-5 max-w-lg text-bone/70">No subscriptions, no accounts, no lock-in. Free apps that keep your data on your computer, and custom apps where the code is yours</p>
        <div className="pointer-events-auto mt-8 flex flex-wrap justify-center gap-2.5">
          <MagneticButton href="#apps" solid icon={<ArrowDownToLine className="size-4" strokeWidth={1.6} />}>Get the apps</MagneticButton>
          <MagneticButton onClick={focusIdeaForm} icon={<Lightbulb className="size-4" strokeWidth={1.6} />}>Suggest an idea</MagneticButton>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-5 z-10 grid grid-cols-3 items-end px-5">
        <span className="ui text-bone/70">Apps by Hextrove</span>
        <span className="ui pointer-events-none text-center text-bone/70">
          <span className="hidden md:inline">Move your cursor to see colour</span>
          <span className="md:hidden">Touch to see colour</span>
        </span>
        <div className="flex justify-end gap-5">
          <button type="button" onClick={togglePlay} className="ui text-bone/70 hover:text-bone">{paused ? 'Play' : 'Pause'}</button>
          <a href="#statement" className="ui hidden text-bone/70 hover:text-bone sm:inline">Scroll</a>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ commit-graph statement (scroll-scrubbed) */

export function Manifesto() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start 75%', 'end 60%'] })
  const line = useTransform(p, [0, 0.9], [0, 1])
  const rows: [string, string][] = [
    ['We are a small', 'team of engineers'],
    ['and designers who', 'make apps for'],
    ['people, not for', 'pitch decks.'],
    ['No subscriptions,', 'no lock-in.'],
  ]
  const words = rows.flatMap(([l, r]) => [...l.split(' '), ...r.split(' ')]).length
  let k = 0
  const scrub = (text: string) =>
    text.split(' ').map((w, i, arr) => {
      const at = (k++ / words) * 0.85
      return <span key={i}><ScrubWord p={p} at={at}>{w}</ScrubWord>{i < arr.length - 1 ? ' ' : ''}</span>
    })

  return (
    <section ref={ref} data-title="Studio" className="bg-bone py-28 md:py-44">
      <div className="relative mx-auto grid max-w-5xl grid-cols-[1fr_auto_1fr] items-center gap-x-3 gap-y-1 px-4 md:gap-x-6">
        <span aria-hidden className="absolute bottom-3 left-1/2 top-3 w-px -translate-x-1/2 bg-line" />
        <motion.span aria-hidden style={{ scaleY: line }} className="absolute bottom-3 left-1/2 top-3 w-px origin-top -translate-x-1/2 bg-graphite" />
        {rows.map(([l, r], i) => (
          <div key={i} className="contents">
            <p className="serif-giant text-right text-[clamp(1.2rem,3.4vw,2.6rem)] leading-[1.15]">{scrub(l)}</p>
            <Node p={p} at={(i / rows.length) * 0.85} last={i === rows.length - 1} />
            <p className="serif-giant text-[clamp(1.2rem,3.4vw,2.6rem)] leading-[1.15]">{scrub(r)}</p>
          </div>
        ))}
      </div>
      <Reveal className="ui mx-auto mt-12 grid max-w-sm grid-cols-2 gap-x-6 text-center text-ash">
        <span>Built in the open</span>
        <span>Shaped by your ideas</span>
      </Reveal>
      <Reveal delay={0.1} className="mt-8 text-center">
        <a href="#apps" className="ui border-b border-graphite pb-0.5 text-graphite hover:border-transparent">See the apps</a>
      </Reveal>
    </section>
  )
}

function Node({ p, at, last }: { p: MotionValue<number>; at: number; last: boolean }) {
  const scale = useTransform(p, [at, at + 0.05], [0.4, 1])
  const bg = useTransform(p, [at, at + 0.05], ['#ecebe7', last ? '#151413' : '#34332f'])
  return <motion.span aria-hidden style={{ scale, backgroundColor: bg }} className={cn('relative z-10 mx-auto block rounded-full border border-graphite', last ? 'size-5' : 'size-3.5')} />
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
      <SectionRow n="01" a="What we make" b="Every device" c="One standard" />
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
        <SectionRow n="04" a="How it works" b="From your idea" c="To your phone" dark />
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

export function Footer() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end end'] })
  const scale = useTransform(p, [0, 1], [0.82, 1])
  const opacity = useTransform(p, [0, 0.6], [0.2, 1])
  const markY = useTransform(p, [0, 1], ['40%', '0%'])
  return (
    <footer className="overflow-hidden bg-soot text-bone">
      <div ref={ref} className="border-t border-bone/15 px-5 py-24 text-center md:py-36">
        <p className="ui text-bone/50">Next</p>
        <motion.h2 style={{ scale, opacity }} className="serif-giant mt-6 text-[clamp(2.6rem,8vw,7.5rem)]">Got an idea<br />for an app?</motion.h2>
        <Reveal delay={0.1}>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={focusIdeaForm} className="ui bg-bone px-8 py-4 text-soot hover:bg-white">Suggest an idea</button>
            <a href="#apps" className="ui border border-bone/40 px-8 py-4 text-bone hover:border-bone">Get the apps</a>
            <a href="#commission" className="ui border border-bone/40 px-8 py-4 text-bone hover:border-bone">Commission an app</a>
            <a href="#students" className="ui border border-bone/40 px-8 py-4 text-bone hover:border-bone">Student projects</a>
          </div>
        </Reveal>
      </div>
      <div className="ui grid gap-6 border-t border-bone/15 px-5 py-8 text-bone/60 md:grid-cols-5">
        <a href="#apps" className="hover:text-bone">Download</a>
        <a href="#ideas" className="hover:text-bone">Ideas board</a>
        <a href="#commission" className="hover:text-bone">Commission an app</a>
        <a href="#students" className="hover:text-bone">Student projects</a>
        <span className="flex gap-4 md:justify-end"><a href="/privacy" className="hover:text-bone">Privacy</a><span>Photos and footage via Pexels</span></span>
      </div>
      <motion.p aria-hidden style={{ y: markY }} className="serif-giant select-none whitespace-nowrap px-2 pb-4 text-center text-[19.5vw] leading-[0.8] text-bone">Hextrove</motion.p>
    </footer>
  )
}

/* ------------------------------------------------------------------ section tracker */

export function useSectionTitle() {
  const [title, setTitle] = useState('Studio')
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
