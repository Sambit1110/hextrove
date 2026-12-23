import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Pause, Play } from 'lucide-react'
import { milestones, span } from '../../worker/src/model'
import { FOCUS, Scene } from '@/scene/Scene'
import { SCREENS, cover, type Shape } from '@/scene/night'
import { skyOver } from '@/team/NightLine'
import { END, HOUR, PEOPLE, START, TALK, sampleRoom, type Talk } from './sample'

/** The night runs from dusk to morning, in hours since the example team started. */
const FROM = 8.35
const TO = 22
const SECONDS = 76
/** Then the day rushes past and it's evening again. */
const REWIND = 5
const EASE = [0.2, 0.7, 0.2, 1] as const

const clock = (h: number) => new Date(START + Math.round(h * 30) * 120_000).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })

export function Hero() {
  const calm = useReducedMotion()
  const hour = useRef(10 + FROM)
  const at = useRef(FROM)
  const [h, setH] = useState(FROM)
  const [playing, setPlaying] = useState(!calm)
  const [rushing, setRushing] = useState(false)
  const [shape, setShape] = useState<Shape>('land')
  const box = useRef<HTMLElement>(null)

  const go = useCallback((to: number) => { at.current = to; hour.current = 10 + to; setH(Math.round(to * 30) / 30) }, [])

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    let rush = 0
    let seen = true
    const tick = (t: number) => {
      const dt = Math.min(0.1, (t - last) / 1000)
      last = t
      if (at.current < TO) go(Math.min(TO, at.current + (dt * (TO - FROM)) / SECONDS))
      else {
        // hold the morning for a moment, then spin the sky round to dusk
        rush += dt / REWIND
        const k = Math.max(0, (rush - 0.4) / 0.6)
        if (k > 0) setRushing(true)
        hour.current = 10 + TO + (24 + FROM - TO) * (k * k * (3 - 2 * k))
        if (rush >= 1) { rush = 0; setRushing(false); go(FROM) }
      }
      raf = seen ? requestAnimationFrame(tick) : 0
    }
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(tick) }
    })
    if (box.current) io.observe(box.current)
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); io.disconnect(); setRushing(false) }
  }, [playing, go])

  const getRoom = useCallback(() => { const now = START + at.current * HOUR; return { room: sampleRoom(now), now } }, [])
  const talk = rushing ? undefined : TALK.find((t) => h >= t.at && h < t.answer[0] + 1)

  return (
    <section ref={box} className="relative h-[100svh] min-h-[640px] overflow-hidden bg-[#0c0c0e] text-bone">
      <Scene hour={hour} room={getRoom} poster="dusk" onShape={setShape} />
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{
        background: shape === 'land'
          ? 'linear-gradient(90deg, rgba(10,10,12,.9) 0%, rgba(10,10,12,.7) 28%, rgba(10,10,12,0) 56%), linear-gradient(0deg, rgba(10,10,12,.8) 0%, rgba(10,10,12,0) 26%), linear-gradient(180deg, rgba(10,10,12,.62) 0%, rgba(10,10,12,0) 15%)'
          : 'linear-gradient(180deg, rgba(10,10,12,.78) 0%, rgba(10,10,12,.72) 56%, rgba(10,10,12,0) 72%), linear-gradient(0deg, rgba(10,10,12,.95) 0%, rgba(10,10,12,.8) 18%, rgba(10,10,12,0) 32%)',
      }} />

      {shape === 'land' && <Desks talk={talk} h={h} box={box} />}

      <div className="absolute inset-0 z-10 flex flex-col px-5 pb-6 pt-24 landscape:justify-end landscape:pt-0 md:px-8 md:pb-7">
        {/* index.html holds a copy of this block so the words show before any code loads: change both */}
        <div className="mb-auto max-w-[40rem] landscape:my-auto landscape:pt-16">
          <h1 className="font-display text-[clamp(3rem,min(8.2vw,13.5svh),8.4rem)] leading-[.94] tracking-[-.015em]">
            <span className="block">Finish the</span>
            <span className="block">hackathon</span>
          </h1>
            <p className="mt-5 max-w-[30rem] landscape:mt-6 text-[17px] leading-relaxed text-bone/85 md:text-[19px]">One room for your team and everyone’s coding agent. It holds the plan, splits the work and lets your agents sort problems out with each other.</p>
            <div className="mt-7 flex flex-wrap items-center gap-2 sm:gap-3">
              <a href="/team/#new" className="inline-flex min-h-13 items-center rounded-full bg-bone px-5 text-[16px] sm:px-7 sm:text-[17px] text-soot transition-[background-color,transform] duration-200 hover:bg-white active:scale-[.97]">Start a team room</a>
              <a href="/team/#join" className="inline-flex min-h-13 items-center rounded-full border border-bone/35 px-5 text-[16px] sm:text-[17px] transition-[border-color,background-color,transform] duration-200 hover:border-bone hover:bg-bone/10 active:scale-[.97]">Join a room</a>
            </div>
            <p className="mt-4 text-[15px] leading-snug text-bone/85">Free, no accounts. Connects to Claude Code, Codex, Cursor and OpenCode.</p>
        </div>

        {shape === 'port' && <Caption talk={talk} h={h} />}
        <SkyBar h={h} rushing={rushing} playing={playing} onPlay={() => setPlaying(!playing)} onScrub={(to) => { setPlaying(false); setRushing(false); go(to) }} />
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ the night, as a line you can drag */

function SkyBar({ h, rushing, playing, onPlay, onScrub }: { h: number; rushing: boolean; playing: boolean; onPlay(): void; onScrub(h: number): void }) {
  const background = useMemo(() => skyOver(START + FROM * HOUR, START + TO * HOUR), [])
  const now = START + h * HOUR
  const pos = ((h - FROM) / (TO - FROM)) * 100
  const marks = milestones({ startsAt: START, endsAt: END }).slice(0, 3).map((m) => ({ ...m, h: (m.at - START) / HOUR }))
  return (
    <motion.div className="mt-4 landscape:mt-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.9 }}>
      <div className="flex items-end justify-between gap-4">
        <p className="flex flex-wrap items-baseline gap-x-3 text-[15px] text-bone/75">
          <span className="font-display text-[1.9rem] leading-none text-bone tnum">{rushing ? 'Another day' : clock(h)}</span>
          {!rushing && <span className="tnum">{span(END - now)} left for this example team</span>}
        </p>
        <button type="button" onClick={onPlay} aria-label={playing ? 'Pause the night' : 'Play the night'} className="-mb-2 grid size-11 shrink-0 place-items-center rounded-full text-bone/75 hover:bg-bone/10 hover:text-bone">
          {playing ? <Pause className="size-4.5" strokeWidth={1.6} /> : <Play className="size-4.5" strokeWidth={1.6} />}
        </button>
      </div>
      <div className="relative mt-2 h-9">
        <div aria-hidden className="absolute inset-x-0 top-3 h-3 overflow-hidden rounded-full ring-1 ring-bone/15" style={{ background }}>
          {marks.map((m) => <span key={m.id} className="absolute inset-y-0 w-0.5 bg-soot/70" style={{ left: `${((m.h - FROM) / (TO - FROM)) * 100}%` }} />)}
        </div>
        <span aria-hidden className="pointer-events-none absolute top-[1.125rem] size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-soot shadow-[0_0_18px_2px_rgba(255,255,255,.35)] transition-opacity" style={{ left: `clamp(12px, ${pos}%, calc(100% - 12px))`, opacity: rushing ? 0 : 1 }} />
        <input type="range" min={FROM} max={TO} step={0.05} value={h} onChange={(e) => onScrub(Number(e.target.value))} aria-label="Time of night" aria-valuetext={clock(h)}
          className="peer absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0" />
        <span aria-hidden className="pointer-events-none absolute inset-x-[-4px] inset-y-1 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-bone" />
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ messages passing between the laptops */

const DESK: Record<string, number> = { a: 0, b: 1, c: 2 }
const LIFT: Record<string, number> = { a: 34, b: 34, c: 128 }
const agentOf = (id: string) => { const p = PEOPLE.find((x) => x.id === id)!; return `${p.name}’s ${p.agent}` }

function Desks({ talk, h, box }: { talk?: Talk; h: number; box: React.RefObject<HTMLElement | null> }) {
  const [size, setSize] = useState({ w: 0, h: 0 })
  useEffect(() => {
    const el = box.current!
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [box])
  if (size.w < 1000 || !SCREENS.land.length) return null
  const f = cover('land', size.w, size.h, FOCUS.land)
  const top = (who: string) => {
    const q = SCREENS.land[DESK[who]]
    const x = (q[0][0] + q[1][0]) / 2, y = Math.min(q[0][1], q[1][1])
    return { x: ((x - f.x) / f.sx) * size.w, y: ((y - f.y) / f.sy) * size.h }
  }
  const answered = talk && h >= talk.answer[0]
  const from = talk && top(talk.from)
  const to = talk && top(talk.answer[1])
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden lg:block">
      <AnimatePresence>
        {talk && from && to && (
          <motion.div key={talk.at} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
            <svg className="absolute inset-0 size-full" fill="none">
              <Flight from={from} to={to} />
              {answered && <Flight from={to} to={from} />}
            </svg>
            <Said who={talk.from} at={from} text={talk.text} dim={answered} width={size.w} />
            {answered && <Said who={talk.answer[1]} at={to} text={talk.answer[2]} width={size.w} />}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

interface P { x: number; y: number }
function Flight({ from, to }: { from: P; to: P }) {
  const d = `M${from.x} ${from.y} Q${(from.x + to.x) / 2} ${Math.min(from.y, to.y) - 30 - Math.abs(to.x - from.x) * 0.16} ${to.x} ${to.y}`
  return (
    <>
      <motion.path d={d} stroke="#ecebe7" strokeWidth={1.2} initial={{ pathLength: 0, opacity: 0.5 }} animate={{ pathLength: 1, opacity: 0.22 }} transition={{ duration: 1.1, ease: 'easeInOut' }} />
      <motion.path d={d} pathLength={1} stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeDasharray=".001 1.2" style={{ filter: 'drop-shadow(0 0 6px #fff) drop-shadow(0 0 16px #ffd9a0)' }}
        initial={{ strokeDashoffset: 0, opacity: 1 }} animate={{ strokeDashoffset: -1, opacity: [1, 1, 0] }} transition={{ duration: 1.1, ease: 'easeInOut', opacity: { duration: 1.5, times: [0, 0.75, 1] } }} />
    </>
  )
}

function Said({ who, at, text, dim, width }: { who: string; at: P; text: string; dim?: boolean; width: number }) {
  const w = 264
  const left = Math.min(width - w - 24, Math.max(24, at.x - w / 2))
  return (
    <motion.div className="absolute" style={{ left, width: w, top: at.y - LIFT[who], y: '-100%' }}
      initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: dim ? 0.6 : 1, scale: 1 }} transition={{ duration: 0.45, ease: EASE }}>
      <div className="rounded-xl bg-[#121214]/82 px-4 py-3 text-[14.5px] leading-snug shadow-[0_12px_40px_rgba(0,0,0,.4)] backdrop-blur-md">
        <p className="text-[13px] text-bone/60">{agentOf(who)}</p>
        <p className="mt-0.5">{text}</p>
      </div>
      <span className="absolute top-full w-px bg-gradient-to-b from-bone/50 to-bone/0" style={{ left: at.x - left, height: LIFT[who] - 4 }} />
    </motion.div>
  )
}

/** Phones have no room for speech above the laptops, so it sits on one line. */
function Caption({ talk, h }: { talk?: Talk; h: number }) {
  const answered = talk && h >= talk.answer[0]
  return (
    <div aria-hidden className="h-[4.1rem] overflow-hidden text-[14.5px] leading-snug">
      <AnimatePresence mode="wait">
        {talk && (
          <motion.div key={`${talk.at}${answered}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <p className="text-[13px] text-bone/60">{answered ? `${agentOf(talk.answer[1])} answers` : agentOf(talk.from)}</p>
            <p className="mt-0.5">{answered ? talk.answer[2] : talk.text}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
