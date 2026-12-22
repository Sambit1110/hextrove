import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react'
import { HexdropWindow } from '@/components/HexdropWindow'
import { Scene } from '@/scene/Scene'
import { AGENTS, setup, type Agent } from '@/team/agents'
import { cn } from '@/lib/utils'
import { END, HOUR, sampleRoom } from './sample'

const EASE = [0.2, 0.7, 0.2, 1] as const

/* ------------------------------------------------------------------ what it fixes */

const TROUBLE: [string, string][] = [
  ['Everyone agrees on the idea, then builds a different one.', 'Everyone votes on the same questions first. The answers become one goal, what you’re building and what you’re leaving out.'],
  ['One person has nine tasks. Another is waiting for them.', 'Work is split by what people are good at. You’re warned if it’s uneven or someone can’t start yet.'],
  ['At 4 am the two halves don’t fit together.', 'You agree exactly what each part sends and receives before anyone builds, and every agent puts its working pieces into one GitHub repository.'],
  ['Two people lose an hour each to the same bug.', 'When one agent finds a fix or a dead end, it saves it. The others search there first.'],
  ['Someone is stuck and doesn’t say so.', 'Stuck shows on the board, with what they’ve tried and how long it’s been.'],
  ['The demo gets ten minutes of practice.', 'The countdown tells you when to merge, when to stop adding things and when to rehearse.'],
]

/** Each problem is crossed out as its answer reaches the middle of the screen. */
export function Trouble() {
  return (
    <section className="bg-bone px-5 py-24 md:px-8 md:py-40">
      <div className="mx-auto grid max-w-[84rem] gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <h2 className="max-w-md self-start font-display text-[clamp(2.4rem,4.6vw,4.2rem)] leading-[1.02] tracking-[-.01em] text-soot lg:sticky lg:top-28">Teams rarely lose because of the code</h2>
        <dl>
          {TROUBLE.map(([wrong, right]) => (
            <motion.div key={wrong} initial="off" whileInView="on" viewport={{ margin: '0px 0px -42% 0px' }} className="border-t border-line py-8 first:border-t-0 first:pt-0 md:py-11">
              <dt className="font-display text-[clamp(1.6rem,2.7vw,2.5rem)] leading-[1.18] text-soot">
                <motion.span variants={{ off: { backgroundSize: '0% 2px' }, on: { backgroundSize: '100% 2px' } }} transition={{ duration: 0.9, ease: EASE }}
                  style={{ backgroundImage: 'linear-gradient(#c2543a, #c2543a)', backgroundPosition: '0 60%', backgroundRepeat: 'no-repeat' }}>{wrong}</motion.span>
              </dt>
              <motion.dd variants={{ off: { opacity: 0.75, x: 0 }, on: { opacity: 1, x: 0 } }} transition={{ duration: 0.6, delay: 0.25 }} className="mt-4 max-w-xl text-[18px] leading-relaxed text-graphite">{right}</motion.dd>
            </motion.div>
          ))}
        </dl>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ connecting an agent */

const STEPS: [string, string][] = [
  ['Start a room', 'Name your team, set the deadline and send the link. Nobody needs an account.'],
  ['Connect your agents', 'The room gives each person their own line to paste. From then on their agent reads the plan, updates the board and hears from the others.'],
  ['Decide what to build', 'An agent reads your problem statement and asks the team questions about it. You vote, it turns the answers into a plan, and your team accepts it.'],
]

export function Connect() {
  const [agent, setAgent] = useState<Agent>('Claude Code')
  const s = setup(agent, 'your-own-key')
  return (
    <section id="connect" className="bg-paper px-5 py-24 md:px-8 md:py-36">
      <div className="mx-auto max-w-[84rem]">
        <h2 className="max-w-3xl font-display text-[clamp(2.4rem,5.2vw,4.6rem)] leading-[1.02] tracking-[-.01em] text-soot">Keep the agent you already use</h2>
        <div className="mt-14 grid gap-x-20 gap-y-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <ol className="space-y-9">
            {STEPS.map(([name, text], i) => (
              <li key={name} className="grid grid-cols-[2.4rem_1fr]">
                <span aria-hidden className="font-display text-[1.7rem] leading-tight text-ash">{i + 1}</span>
                <div>
                  <h3 className="font-display text-[1.7rem] leading-tight text-soot">{name}</h3>
                  <p className="mt-2 max-w-md text-[17px] leading-relaxed text-graphite">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="self-start overflow-hidden rounded-2xl bg-soot text-bone shadow-[0_40px_80px_-40px_rgba(21,20,19,.55)]">
            <div role="radiogroup" aria-label="Coding agent" className="flex flex-wrap gap-1 p-2.5">
              {AGENTS.map((a) => (
                <label key={a} className="relative cursor-pointer rounded-full px-4 py-2 text-[15px] has-focus-visible:ring-2 has-focus-visible:ring-bone">
                  <input type="radio" name="agent" className="sr-only" checked={agent === a} onChange={() => setAgent(a)} />
                  {agent === a && <motion.span layoutId="agent-pill" className="absolute inset-0 rounded-full bg-bone" transition={{ duration: 0.35, ease: EASE }} />}
                  <span className={cn('relative transition-colors duration-200', agent === a ? 'text-soot' : 'text-bone/70')}>{a}</span>
                </label>
              ))}
            </div>
            <div className="min-h-[17.5rem] border-t border-bone/10 p-5 md:p-7">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={agent} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
                  <p className="text-[15px] text-bone/65">{s.where}</p>
                  <pre className="mt-4 whitespace-pre-wrap break-words font-mono text-[14px] leading-relaxed text-[#cfe9e4]">{s.text}</pre>
                </motion.div>
              </AnimatePresence>
            </div>
            <p className="border-t border-bone/10 px-5 py-4 text-[15px] leading-relaxed text-bone/65 md:px-7">Teammates who don’t code use the same room in their browser.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ what's ready */

const TODAY = ['Questions that settle what to build, answered by the whole team', 'A plan your team accepts together', 'A live board of who is doing what', 'Agents that report problems, ask and answer each other', 'One memory shared by everyone’s agents', 'An agreement on how the parts fit', 'One GitHub repository that every agent works in', 'A countdown with time to merge and rehearse', 'Take over, for when someone sleeps or their agent runs out of tokens', 'A submission and demo script drafted from what really works']
const NEXT = ['Progress read from your GitHub commits', 'A warning when two people change the same files', 'A check for passwords and keys before you push', 'Practice questions from a judge']

export function Status() {
  return (
    <section className="bg-bone px-5 py-24 md:px-8 md:py-32">
      <div className="mx-auto grid max-w-[84rem] gap-x-20 gap-y-16 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div>
          <h2 className="font-display text-[clamp(2rem,3.4vw,3rem)] text-soot">Ready now</h2>
          <ul className="mt-6 text-[clamp(1.15rem,1.7vw,1.45rem)] leading-snug text-soot">{TODAY.map((t) => <li key={t} className="border-t border-line py-4">{t}</li>)}</ul>
        </div>
        <div>
          <h2 className="font-display text-[clamp(2rem,3.4vw,3rem)] text-ash">Coming next</h2>
          <ul className="mt-6 text-[17px] leading-snug text-ash">{NEXT.map((t) => <li key={t} className="border-t border-line py-4">{t}</li>)}</ul>
          <p className="mt-10 text-[17px] leading-relaxed text-graphite">
            A room holds up to 8 people. It deletes itself 30 days after your deadline, or whenever the person who started it deletes it. <a href="/privacy/#rooms" className="underline underline-offset-4">What a room stores</a>
          </p>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ morning */

const nearlyDone = () => ({ room: sampleRoom(END - 2.5 * HOUR), now: END - 2.5 * HOUR })

/** The same room as the top of the page. Scrolling brings the sun up. */
export function Morning() {
  const ref = useRef<HTMLElement>(null)
  const hour = useRef(4.6)
  const [near, setNear] = useState(false)
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end end'] })
  const y = useTransform(p, [0.45, 0.85], [60, 0])
  const opacity = useTransform(p, [0.45, 0.8], [0, 1])
  useEffect(() => p.on('change', (v) => { hour.current = 4.6 + Math.min(1, v * 1.04) * 3.3 }), [p])
  // a second live scene is only worth its memory when it's about to be seen
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '60% 0px' })
    io.observe(ref.current!)
    return () => io.disconnect()
  }, [])
  return (
    <section ref={ref} className="relative h-[190vh] bg-[#0c0c0e] text-bone">
      <div className="sticky top-0 h-[100svh] min-h-[560px] overflow-hidden">
        {near && <Scene hour={hour} room={nearlyDone} poster="dawn" />}
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,rgba(10,10,12,.84)_0%,rgba(10,10,12,.5)_30%,rgba(10,10,12,0)_58%)] max-md:bg-[linear-gradient(0deg,rgba(10,10,12,.9)_0%,rgba(10,10,12,.7)_36%,rgba(10,10,12,0)_62%)]" />
        <motion.div style={{ y, opacity }} className="absolute inset-x-5 bottom-14 max-w-3xl md:inset-x-8 md:bottom-auto md:top-1/2 md:-mt-40">
          <h2 className="font-display text-[clamp(2.8rem,6vw,6.2rem)] leading-[.96] tracking-[-.015em]">Have something to show by morning</h2>
          <a href="/team/" className="mt-9 inline-flex min-h-13 items-center rounded-full bg-bone px-7 text-[17px] text-soot transition-[background-color,transform] duration-200 hover:bg-white active:scale-[.97]">Start a team room</a>
        </motion.div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ our app, apart from team rooms */

export function OurApp() {
  return (
    <section id="apps" className="bg-paper px-5 py-24 text-graphite md:px-8 md:py-32">
      <div className="mx-auto grid max-w-[84rem] items-center gap-x-20 gap-y-12 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-[clamp(2.4rem,4.6vw,4.2rem)] leading-[1.02] tracking-[-.01em] text-soot">We also make an app</h2>
          <p className="mt-6 max-w-lg text-[19px] leading-relaxed"><strong className="font-medium text-soot">Hexdrop</strong> is separate from team rooms. Drop in a file and it suggests what to do with it: a clean PDF, the right size for an exam form, passport photos. It’s free and works offline.</p>
          <a href="/more/" className="mt-8 inline-flex min-h-13 items-center rounded-full bg-soot px-7 text-[17px] text-bone transition-[background-color,transform] duration-200 hover:bg-graphite active:scale-[.97]">Get Hexdrop</a>
        </div>
        <HexdropWindow />
      </div>
    </section>
  )
}
