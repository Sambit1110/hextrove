import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react'
import { MAKES, PROCESS } from '@/data/site'
import { cn } from '@/lib/utils'
import { Glyph } from './Glyph'
import { Mark } from './Mark'
import { DrawRule, GiantTitle, Reveal } from './Motion'

/* ------------------------------------------------------------------ chrome */

export interface PageLink { href: string; label: string }

export function Chrome({ links, cta }: { links: PageLink[]; cta: PageLink }) {
  const [menu, setMenu] = useState(false)
  // out of the way while reading down, back as soon as you scroll up
  const [away, setAway] = useState(false)
  const [top, setTop] = useState(true)
  const { scrollY } = useScroll()
  useMotionValueEvent(scrollY, 'change', (y) => {
    const last = scrollY.getPrevious() ?? 0
    setTop(y < 40)
    if (Math.abs(y - last) > 2) setAway(y > last && y > 200)
  })
  useEffect(() => {
    if (!menu) return
    document.documentElement.style.overflow = 'hidden'
    return () => { document.documentElement.style.overflow = '' }
  }, [menu])
  return (
    <>
      <header className={cn('fixed inset-x-0 top-0 z-40 text-bone transition-transform duration-300 focus-within:translate-y-0', away && '-translate-y-full')}>
        <div aria-hidden className={cn('absolute inset-0 bg-soot/85 backdrop-blur-xl transition-opacity duration-300', top && 'opacity-0')} />
        <div className="relative flex h-16 items-center justify-between gap-6 px-5 text-[15px] md:px-8">
          <a href="/" className="-ml-2 flex items-center gap-2 rounded-full p-2 text-[17px]"><Mark className="size-5" /> Hextrove</a>
          <div className="flex items-center gap-1">
            <nav aria-label="Main" className="mr-4 hidden lg:flex">
              {links.map((l) => <a key={l.href} href={l.href} className="rounded-full px-4 py-2 text-bone/75 transition-colors hover:bg-bone/10 hover:text-bone">{l.label}</a>)}
            </nav>
            <button type="button" onClick={() => setMenu(true)} className="rounded-full px-4 py-2 lg:hidden">Menu</button>
            <a href={cta.href} className="whitespace-nowrap rounded-full border border-bone/35 px-4 py-2 transition-colors hover:border-bone hover:bg-bone hover:text-soot max-sm:hidden">{cta.label}</a>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex flex-col bg-soot px-5 text-bone lg:hidden" role="dialog" aria-modal="true" aria-label="Menu" onKeyDown={(e) => { if (e.key === 'Escape') setMenu(false) }}>
            <div className="flex h-16 items-center justify-between">
              <span className="flex items-center gap-2 text-[17px]"><Mark className="size-5" /> Hextrove</span>
              <button type="button" onClick={() => setMenu(false)} className="-mr-3 rounded-full px-4 py-2" autoFocus>Close</button>
            </div>
            <nav className="mb-12 mt-auto flex flex-col gap-1" aria-label="Mobile">
              {[...links, cta].map((l, i) => (
                <motion.a key={l.href} href={l.href} onClick={() => setMenu(false)} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, ease: [0.2, 0.7, 0.2, 1], delay: 0.04 * i }}
                  className="py-2 font-display text-[2.3rem] leading-tight">{l.label}</motion.a>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

/* ------------------------------------------------------------------ disciplines */

export function Disciplines() {
  return (
    <section id="disciplines" className="bg-bone">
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
    <section id="process" ref={ref} className="relative bg-soot text-bone lg:h-[320vh]">
      <div className="lg:sticky lg:top-0 lg:flex lg:h-[100svh] lg:flex-col lg:overflow-hidden">
        <GiantTitle text="Idea to app" className="px-4 pt-20 text-[clamp(3rem,10vw,10rem)] lg:pt-24" />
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

export function Footer({ title, cta, links }: { title?: ReactNode; cta?: PageLink; links: PageLink[] }) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end end'] })
  const markY = useTransform(p, [0, 1], ['46%', '0%'])
  return (
    <footer ref={ref} className="overflow-hidden bg-soot text-bone">
      {title && cta && (
        <div className="px-5 py-24 md:px-8 md:py-36">
          <h2 className="max-w-4xl font-display text-[clamp(2.6rem,7vw,6.4rem)] leading-[.98] tracking-[-.015em]">{title}</h2>
          <a href={cta.href} className="mt-10 inline-flex min-h-13 items-center rounded-full bg-bone px-7 text-[17px] text-soot transition-colors hover:bg-white">{cta.label}</a>
        </div>
      )}
      <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-3 px-5 py-8 text-[15px] text-bone/65 md:px-8">
        {links.map((l) => <a key={l.href} href={l.href} className="py-1 hover:text-bone">{l.label}</a>)}
      </nav>
      <motion.p aria-hidden style={{ y: markY }} className="select-none whitespace-nowrap px-2 pb-5 text-center font-display text-[23.5vw] leading-[.82] tracking-[-.03em] text-bone">Hextrove</motion.p>
    </footer>
  )
}
