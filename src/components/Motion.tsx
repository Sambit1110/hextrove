import { useRef, type ReactNode } from 'react'
import { motion, useScroll, useTransform, type MotionValue } from 'motion/react'
import { cn } from '@/lib/utils'

const EASE = [0.2, 0.7, 0.2, 1] as const

/** Fades and lifts its children the first time they scroll into view. */
export function Reveal({ children, delay = 0, y = 36, className }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-8% 0px' }}
      transition={{ duration: 0.9, ease: EASE, delay }}
      className={className}
    >
      {children}
    </motion.div>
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
