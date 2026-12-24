import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react'
import { cn } from '@/lib/utils'
import { FOOT, FOOTER } from '@/links'
import { Mark } from './Mark'

/* ------------------------------------------------------------------ chrome */

export interface PageLink { href: string; label: string }

/** `inset` lines the header up with a page whose content sits in the middle on wide screens. */
export function Chrome({ links, cta, inset }: { links: PageLink[]; cta: PageLink; inset?: boolean }) {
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
        <div className={cn('relative flex h-16 items-center justify-between gap-6 px-5 text-[15px] md:px-8', inset && 'mx-auto max-w-[84rem]')}>
          <a href="/" className="-ml-2 flex items-center gap-2 rounded-full p-2 text-[17px]"><Mark className="size-5" /> Hextrove</a>
          <div className="flex items-center gap-1">
            <nav aria-label="Main" className="mr-4 hidden lg:flex">
              {links.map((l) => <a key={l.href} href={l.href} className="rounded-full px-4 py-2 text-bone/75 transition-colors hover:bg-bone/10 hover:text-bone">{l.label}</a>)}
            </nav>
            <button type="button" onClick={() => setMenu(true)} className="rounded-full px-4 py-2 max-sm:-mr-4 lg:hidden">Menu</button>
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
              <button type="button" onClick={() => setMenu(false)} className="-mr-4 rounded-full px-4 py-2" autoFocus>Close</button>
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

/* ------------------------------------------------------------------ footer */

export function Footer() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end end'] })
  const markY = useTransform(p, [0, 1], ['46%', '0%'])
  return (
    <footer ref={ref} className="overflow-hidden bg-soot text-bone">
      <nav aria-label="Footer" className={FOOT.nav}>
        {FOOTER.map((g) => (
          <div key={g.name}>
            <h2 className={FOOT.name}>{g.name}</h2>
            <ul className={FOOT.list}>{g.links.map(([href, label]) => <li key={href}><a href={href} className={FOOT.link}>{label}</a></li>)}</ul>
          </div>
        ))}
      </nav>
      <motion.p aria-hidden style={{ y: markY }} className="select-none whitespace-nowrap px-2 pb-5 text-center font-display text-[23.5vw] leading-[.82] tracking-[-.03em] text-bone">Hextrove</motion.p>
    </footer>
  )
}
