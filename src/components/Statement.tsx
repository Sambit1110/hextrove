import { useRef, useState } from 'react'
import { motion, useMotionValueEvent, useScroll, useTransform, type MotionValue } from 'motion/react'
import { cn } from '@/lib/utils'

/**
 * Pinned three-step story. Scroll drives everything: the headline inks in line by line
 * while the card on the right moves from a sketch, to code being written, to a live release.
 */
const STAGES = [
  { n: '01', name: 'Idea', note: 'Yours, or ours' },
  { n: '02', name: 'Build', note: 'Built in the open' },
  { n: '03', name: 'Ship', note: 'On your phone' },
]

export function Statement() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const [stage, setStage] = useState(0)
  useMotionValueEvent(p, 'change', (v) => setStage(v < 0.34 ? 0 : v < 0.68 ? 1 : 2))
  const bar = useTransform(p, [0, 1], [0, 1])

  return (
    <section id="statement" ref={ref} data-title="Studio" className="relative h-[420vh] bg-bone">
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden px-5 pb-6 pt-24 md:pt-28">
        <div className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-8 md:grid-cols-[1.1fr_1fr] md:gap-16">
          <div>
            <h2 className="serif-giant text-[clamp(2.7rem,7.4vw,7.6rem)]" aria-label="From idea to the app on your phone">
              <Line p={p} at={0.0} text="From idea" />
              <Line p={p} at={0.34} text="to shipped" />
              <Line p={p} at={0.68} text="software" />
            </h2>
            <p className="mt-6 hidden max-w-sm text-lg font-light leading-relaxed text-graphite md:block">
              Every app starts as an idea, often one of yours. We sketch it, build it in the open and ship it to your phone.
            </p>
          </div>

          <div className="relative mx-auto aspect-[5/4] w-full max-w-[560px]">
            <IdeaCard p={p} />
            <BuildCard p={p} />
            <ShipCard p={p} />
          </div>
        </div>

        <div className="mx-auto w-full max-w-7xl">
          <div className="relative h-px bg-line">
            <motion.span className="absolute inset-y-0 left-0 w-full origin-left bg-graphite" style={{ scaleX: bar }} />
          </div>
          <ol className="mt-4 grid grid-cols-3 gap-4">
            {STAGES.map((s, i) => (
              <li key={s.n} className={cn('transition-colors duration-500', i === stage ? 'text-graphite' : 'text-ash')}>
                <p className="ui tnum">{s.n} {s.name}</p>
                <p className="ui mt-1 hidden opacity-70 sm:block">{s.note}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

function Line({ p, at, text }: { p: MotionValue<number>; at: number; text: string }) {
  const color = useTransform(p, [Math.max(0, at - 0.06), at + 0.04], ['#c9c7c1', '#34332f'])
  const x = useTransform(p, [Math.max(0, at - 0.06), at + 0.04], [at === 0 ? 0 : 24, 0])
  return <motion.span aria-hidden className="block" style={{ color, x }}>{text}</motion.span>
}

/* ---------- card shells ---------- */

function useCard(p: MotionValue<number>, inAt: number | null, outAt: number | null) {
  const pts: number[] = []
  const op: number[] = []
  const y: number[] = []
  const sc: number[] = []
  if (inAt === null) { pts.push(0); op.push(1); y.push(0); sc.push(1) } else { pts.push(inAt - 0.05, inAt + 0.03); op.push(0, 1); y.push(60, 0); sc.push(0.94, 1) }
  if (outAt !== null) { pts.push(outAt - 0.05, outAt + 0.03); op.push(1, 0); y.push(0, -50); sc.push(1, 0.96) }
  else { pts.push(1); op.push(1); y.push(0); sc.push(1) }
  return {
    opacity: useTransform(p, pts, op),
    y: useTransform(p, pts, y),
    scale: useTransform(p, pts, sc),
  }
}

function Shell({ style, dark, label, meta, children }: { style: ReturnType<typeof useCard>; dark?: boolean; label: string; meta: string; children: React.ReactNode }) {
  return (
    <motion.div style={style} className={cn('absolute inset-0 flex flex-col overflow-hidden', dark ? 'bg-soot text-bone' : 'bg-paper text-graphite', 'shadow-[0_40px_80px_-40px_rgba(21,20,19,.35)]')}>
      <div className={cn('ui flex items-center justify-between border-b px-5 py-3', dark ? 'border-bone/10 text-bone/50' : 'border-line text-ash')}>
        <span>{label}</span>
        <span>{meta}</span>
      </div>
      <div className="relative min-h-0 flex-1">{children}</div>
    </motion.div>
  )
}

/* ---------- 01 idea: a sketch draws itself ---------- */

function IdeaCard({ p }: { p: MotionValue<number> }) {
  const style = useCard(p, null, 0.34)
  const draw = useTransform(p, [0, 0.24], [0.05, 1])
  const note = useTransform(p, [0.12, 0.24], [0, 1])
  const stroke = { fill: 'none', stroke: '#34332f', strokeWidth: 1.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <Shell style={style} label="Brief.sketch" meta="Week 1">
      <svg viewBox="0 0 500 360" className="absolute inset-0 size-full" aria-hidden>
        <g {...stroke}>
          <motion.path style={{ pathLength: draw }} d="M40 40 H300 V320 H40 Z" />
          <motion.path style={{ pathLength: draw }} d="M40 76 H300" />
          <motion.path style={{ pathLength: draw }} d="M60 100 H200 M60 120 H170" />
          <motion.path style={{ pathLength: draw }} d="M60 150 H280 V214 H60 Z" />
          <motion.path style={{ pathLength: draw }} d="M60 232 H150 V262 H60 Z M166 232 H280 V262 H166 Z" />
          <motion.path style={{ pathLength: draw }} d="M60 292 H280" strokeWidth="6" />
          <motion.path style={{ pathLength: draw }} d="M316 180 C 350 170, 370 140, 380 110" strokeDasharray="4 6" />
          <motion.path style={{ pathLength: draw }} d="M372 118 L380 108 L386 120" />
        </g>
      </svg>
      <motion.div style={{ opacity: note }} className="absolute right-5 top-6 w-[38%] rotate-2 bg-[#efe9d8] p-4 shadow-sm">
        <p className="serif-giant text-[clamp(.85rem,1.5vw,1.15rem)] leading-tight text-graphite">Customers book a repair in under a minute</p>
        <p className="ui mt-3 text-ash">The idea</p>
      </motion.div>
    </Shell>
  )
}

/* ---------- 02 build: code types itself ---------- */

const CODE: { t: string; dim?: boolean }[] = [
  { t: '// booking.ts', dim: true },
  { t: "import { db, notify } from './core'" },
  { t: '' },
  { t: 'export async function book(slot, user) {' },
  { t: '  const ok = await db.reserve(slot)' },
  { t: "  if (!ok) throw new Error('Slot taken')" },
  { t: '  await notify(user, slot)' },
  { t: '  return { slot, status: "confirmed" }' },
  { t: '}' },
]
const TOTAL = CODE.reduce((n, l) => n + l.t.length + 1, 0)

function BuildCard({ p }: { p: MotionValue<number> }) {
  const style = useCard(p, 0.34, 0.68)
  const typed = useTransform(p, [0.36, 0.6], [0, TOTAL])
  const [n, setN] = useState(0)
  useMotionValueEvent(typed, 'change', (v) => setN(Math.round(v)))
  const done = n >= TOTAL

  let left = n
  return (
    <Shell style={style} dark label="booking.ts" meta="Sprint 3">
      <div className="absolute inset-0 overflow-hidden px-5 py-4 font-mono text-[clamp(9.5px,1.05vw,13.5px)] leading-[1.85]">
        {CODE.map((l, i) => {
          const shown = l.t.slice(0, Math.max(0, left))
          const cursorHere = left >= 0 && left <= l.t.length && !done
          left -= l.t.length + 1
          return (
            <p key={i} className="flex whitespace-pre">
              <span className="w-7 shrink-0 select-none text-bone/25 tnum">{i + 1}</span>
              <span className={cn('overflow-hidden text-ellipsis whitespace-pre', l.dim ? 'text-bone/35' : 'text-bone/85')}>{shown}</span>
              {cursorHere && <span className="g-blink ml-px inline-block w-[0.55em] bg-bone/70">&nbsp;</span>}
            </p>
          )
        })}
        <div className={cn('mt-4 border-t border-bone/10 pt-3 text-bone/50 transition-opacity duration-500', done ? 'opacity-100' : 'opacity-0')}>
          <p>✓ 24 tests passed</p>
          <p>✓ preview deployed</p>
        </div>
      </div>
    </Shell>
  )
}

/* ---------- 03 ship: release goes live ---------- */

function ShipCard({ p }: { p: MotionValue<number> }) {
  const style = useCard(p, 0.68, null)
  const draw = useTransform(p, [0.72, 0.96], [0, 1])
  const [step, setStep] = useState(0)
  useMotionValueEvent(p, 'change', (v) => setStep(v < 0.74 ? 0 : v < 0.82 ? 1 : v < 0.9 ? 2 : 3))
  const pts = [70, 66, 68, 60, 58, 50, 52, 42, 38, 30, 26, 18]
  const d = pts.map((y, i) => `${i ? 'L' : 'M'}${(i / (pts.length - 1)) * 300} ${y}`).join(' ')
  const checks = ['Build passed', 'Deployed to production', 'Monitoring on']

  return (
    <Shell style={style} label="Release 1.0" meta={step === 3 ? 'Live' : 'Deploying'}>
      <div className="absolute inset-0 flex flex-col p-5">
        <div className="flex items-center gap-2">
          <span className={cn('size-2 rounded-full transition-colors duration-500', step === 3 ? 'bg-graphite' : 'bg-line')} />
          <p className="serif-giant text-[clamp(1.4rem,2.6vw,2.2rem)] text-graphite">{step === 3 ? 'Live' : 'Shipping'}</p>
        </div>
        <svg viewBox="0 0 300 80" className="mt-4 w-full" aria-hidden>
          {[20, 40, 60].map((y) => <line key={y} x1="0" x2="300" y1={y} y2={y} stroke="#cdcbc5" strokeWidth=".5" />)}
          <motion.path d={d} fill="none" stroke="#34332f" strokeWidth="1.4" style={{ pathLength: draw }} />
        </svg>
        <p className="ui mt-2 text-ash">Bookings per day, example</p>
        <ul className="mt-auto space-y-2">
          {checks.map((c, i) => (
            <li key={c} className={cn('ui flex items-center gap-3 transition-all duration-500', step > i ? 'translate-x-0 text-graphite opacity-100' : '-translate-x-2 text-ash opacity-0')}>
              <span className="grid size-4 place-items-center border border-graphite text-[9px]">✓</span>{c}
            </li>
          ))}
        </ul>
      </div>
    </Shell>
  )
}
