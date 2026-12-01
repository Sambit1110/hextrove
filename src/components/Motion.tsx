import { useRef, type ReactNode } from 'react'
import { motion, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import { cn } from '@/lib/utils'

const EASE = [0.2, 0.7, 0.2, 1] as const

/** Fades and lifts its children the first time they scroll into view. */
export function Reveal({ children, delay = 0, y = 36, className, as = 'div' }: { children: ReactNode; delay?: number; y?: number; className?: string; as?: 'div' | 'li' }) {
  const Comp = as === 'li' ? motion.li : motion.div
  return (
    <Comp
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-8% 0px' }}
      transition={{ duration: 0.9, ease: EASE, delay }}
      className={className}
    >
      {children}
    </Comp>
  )
}

/** Giant serif title: words rise out of a mask on entry, then drift sideways with scroll. */
export function GiantTitle({ text, className, as: Tag = 'h2' }: { text: string; className?: string; as?: 'h1' | 'h2' }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const x = useTransform(scrollYProgress, [0, 1], ['4%', '-4%'])
  const words = text.split(' ')
  return (
    <div ref={ref} className="overflow-hidden">
      <motion.div style={{ x }}>
        <Tag className={cn('serif-giant text-center', className)} aria-label={text}>
          {words.map((w, i) => (
            <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.06em] align-bottom">
              <motion.span
                className="inline-block"
                initial={{ y: '105%' }}
                whileInView={{ y: '0%' }}
                viewport={{ once: true, margin: '-5% 0px' }}
                transition={{ duration: 1.1, ease: EASE, delay: i * 0.08 }}
              >
                {w}
              </motion.span>
              {i < words.length - 1 && ' '}
            </span>
          ))}
        </Tag>
      </motion.div>
    </div>
  )
}

/** One word whose ink darkens as scroll progress passes its slot. */
export function ScrubWord({ p, at, span = 0.06, children, from = '#c4c2bc', to = '#34332f' }: { p: MotionValue<number>; at: number; span?: number; children: ReactNode; from?: string; to?: string }) {
  const color = useTransform(p, [at, at + span], [from, to])
  return <motion.span style={{ color }}>{children}</motion.span>
}

/**
 * Hero call-to-action: leans toward the cursor, fills with a sweep on hover,
 * and rolls its label. `solid` is the primary style, otherwise frosted glass.
 */
export function MagneticButton({ href, onClick, children, solid, icon }: { href?: string; onClick?: () => void; children: string; solid?: boolean; icon?: ReactNode }) {
  const ref = useRef<HTMLAnchorElement & HTMLButtonElement>(null)
  const mx = useSpring(0, { stiffness: 220, damping: 18, mass: 0.6 })
  const my = useSpring(0, { stiffness: 220, damping: 18, mass: 0.6 })
  // measured once per hover (in page coordinates) so moving the cursor never forces a layout
  const box = useRef<{ cx: number; cy: number } | null>(null)
  const enter = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    box.current = { cx: r.left + r.width / 2 - mx.get() + window.scrollX, cy: r.top + r.height / 2 - my.get() + window.scrollY }
  }
  const move = (e: React.PointerEvent) => {
    const b = box.current
    if (e.pointerType !== 'mouse' || !b) return
    mx.set((e.pageX - b.cx) * 0.28)
    my.set((e.pageY - b.cy) * 0.38)
  }
  const reset = () => { box.current = null; mx.set(0); my.set(0) }
  const ease = 'ease-[cubic-bezier(.2,.7,.2,1)]'
  const cls = cn(
    'group/mb ui relative inline-flex h-12 items-center gap-3 overflow-hidden rounded-full py-1.5 pl-5 pr-1.5 text-[11px] tracking-[0.14em] outline-offset-4 transition-[background-color,border-color,box-shadow] duration-500',
    solid
      ? 'bg-bone text-soot shadow-[0_18px_40px_-18px_rgba(0,0,0,.65),inset_0_1px_0_rgba(255,255,255,.7)] hover:bg-white'
      : 'border border-bone/25 bg-soot/45 text-bone shadow-[0_18px_40px_-20px_rgba(0,0,0,.7),inset_0_1px_0_rgba(255,255,255,.12)] backdrop-blur-xl hover:border-bone/50 hover:bg-soot/60',
  )
  const inner = (
    <>
      {/* light sheen that sweeps across on hover */}
      <span aria-hidden className={cn('pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 translate-x-0 opacity-0 transition-[transform,opacity] duration-700 group-hover/mb:translate-x-[320%] group-hover/mb:opacity-100', ease,
        solid ? 'bg-gradient-to-r from-transparent via-white/80 to-transparent' : 'bg-gradient-to-r from-transparent via-white/15 to-transparent')} />
      {/* label rolls up to a fresh copy */}
      <span className="relative block h-[1.35em] overflow-hidden">
        <span className={cn('block transition-transform duration-500 group-hover/mb:-translate-y-full', ease)}>{children}</span>
        <span aria-hidden className={cn('absolute inset-x-0 top-full block transition-transform duration-500 group-hover/mb:-translate-y-full', ease)}>{children}</span>
      </span>
      {/* circular seal; the icon slides out as a copy slides in */}
      {icon && (
        <span aria-hidden className={cn('relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full transition-transform duration-500 group-hover/mb:scale-105', ease,
          solid ? 'bg-soot text-bone' : 'bg-bone text-soot')}>
          <span className={cn('grid place-items-center transition-transform duration-500', ease, solid ? 'group-hover/mb:translate-y-[160%]' : 'group-hover/mb:translate-x-[160%] group-hover/mb:-translate-y-[160%]')}>{icon}</span>
          <span className={cn('absolute grid place-items-center transition-transform duration-500', ease, solid ? '-translate-y-[160%] group-hover/mb:translate-y-0' : '-translate-x-[160%] translate-y-[160%] group-hover/mb:translate-x-0 group-hover/mb:translate-y-0')}>{icon}</span>
        </span>
      )}
    </>
  )
  const style = { x: mx, y: my }
  return href ? (
    <motion.a ref={ref} href={href} style={style} onPointerEnter={enter} onPointerMove={move} onPointerLeave={reset} whileTap={{ scale: 0.96 }} className={cls}>{inner}</motion.a>
  ) : (
    <motion.button ref={ref} type="button" onClick={onClick} style={style} onPointerEnter={enter} onPointerMove={move} onPointerLeave={reset} whileTap={{ scale: 0.96 }} className={cls}>{inner}</motion.button>
  )
}

/** A rule that draws itself left to right on entry. */
export function DrawRule({ className, delay = 0 }: { className?: string; delay?: number }) {
  return (
    <motion.span
      aria-hidden
      className={cn('block h-px origin-left', className)}
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, margin: '-5% 0px' }}
      transition={{ duration: 1.2, ease: EASE, delay }}
    />
  )
}
