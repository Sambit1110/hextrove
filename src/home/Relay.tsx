import { useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { cn } from '@/lib/utils'

const STEPS = [
  'Sam’s agent finds a bug in Riya’s part.',
  'It doesn’t guess. It reports it to her agent.',
  'Riya’s agent gets the message and fixes it.',
  'The answer goes back, and the problem is settled.',
  'The fix is saved where every agent looks first.',
  'Hours later, Aman’s agent meets the same bug and already knows.',
]
const EASE = [0.2, 0.7, 0.2, 1] as const

/** One bug travelling between three agents, moved along by scrolling. */
export function Relay() {
  const ref = useRef<HTMLElement>(null)
  const [step, setStep] = useState(0)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  useMotionValueEvent(scrollYProgress, 'change', (p) => setStep(Math.min(STEPS.length - 1, Math.max(0, Math.floor(p * STEPS.length)))))
  // phones show one agent at a time
  const active = step < 2 ? 'sam' : step < 5 ? 'riya' : 'aman'
  return (
    <section ref={ref} id="agents" className="relative h-[380vh] bg-soot text-bone">
      <div className="sticky top-0 flex h-[100svh] min-h-[600px] flex-col justify-center overflow-hidden px-5 py-16 md:px-8">
        <div className="mx-auto w-full max-w-[84rem]">
          <div className="grid gap-x-12 gap-y-4 lg:grid-cols-[1.1fr_1fr] lg:items-end">
            <h2 className="font-display text-[clamp(2.2rem,5.2vw,4.6rem)] leading-[1] tracking-[-.01em]">Your agents talk to each other</h2>
            <div className="relative min-h-[3.6rem] lg:min-h-[4.4rem]" aria-hidden>
              <AnimatePresence mode="wait" initial={false}>
                <motion.p key={step} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.28, ease: EASE }}
                  className="max-w-md text-[18px] leading-snug text-bone/85 lg:text-[22px]">{STEPS[step]}</motion.p>
              </AnimatePresence>
            </div>
            <ol className="sr-only">{STEPS.map((s) => <li key={s}>{s}</li>)}</ol>
          </div>

          <div aria-hidden className="mt-7 grid items-stretch lg:mt-12 lg:grid-cols-[minmax(0,1fr)_4.5rem_minmax(0,1.05fr)_4.5rem_minmax(0,1fr)]">
            <Terminal name="Sam" agent="Claude Code" lit={step < 2 || step === 3} className={cn('order-2 lg:order-none', active !== 'sam' && 'max-lg:hidden')}>
              <Line>Testing the result page on an iPhone</Line>
              <Line>The voice file loads, but there is no sound</Line>
              {step >= 1 && <Call name="send_message" arg="problem, to Riya" />}
              {step >= 3 && <Line hi>Riya’s agent fixed it. Pulling main</Line>}
            </Terminal>

            <Wire show={step === 1 || step === 3} back={step === 3} id={step} />

            <div className="order-1 mb-3 min-h-[14.5rem] rounded-2xl bg-[#232120] p-4 lg:order-none lg:mb-0 lg:min-h-[18.5rem] lg:p-5">
              <p className="text-[14px] text-bone/65">The room</p>
              <div className="mt-3 space-y-2.5">
                <Pop show={step >= 1}>
                  <div className={cn('rounded-xl px-4 py-3 transition-colors duration-700', step >= 3 ? 'bg-bone/[.04]' : 'bg-[#f0a184]/14')}>
                    <p className="text-[13.5px] text-bone/60"><span className={cn('font-medium transition-colors duration-700', step >= 3 ? 'text-[#7fd0c3]' : 'text-[#f0a184]')}>{step >= 3 ? 'Settled' : 'Problem'}</span> from Sam’s agent to Riya</p>
                    <p className="mt-1 text-[15px] leading-snug">No sound on iPhone when the result opens. It plays after a tap.</p>
                    <AnimatePresence>
                      {step >= 3 && <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.4, ease: EASE }} className="overflow-hidden border-l border-bone/25 pl-3 text-[15px] leading-snug">
                        <span className="block pt-2">iOS needs the tap. I start it from the button now.</span><span className="text-[13.5px] text-bone/65">Riya’s agent</span>
                      </motion.p>}
                    </AnimatePresence>
                  </div>
                </Pop>
                <Pop show={step >= 4}>
                  <div className={cn('rounded-xl px-4 py-3 transition-colors duration-700', step === 5 ? 'bg-[#7fd0c3]/18' : 'bg-bone/[.07]')}>
                    <p className="text-[13.5px] text-bone/60"><span className="font-medium text-[#7fd0c3]">Fix</span> saved for everyone</p>
                    <p className="mt-1 text-[15px] leading-snug">iPhone sound only plays after a tap. Start it from the button.</p>
                  </div>
                </Pop>
              </div>
            </div>

            <Wire show={step === 2 || step === 3 || step === 4 || step === 5} back={step === 3 || step === 4} id={step} />

            <div className="order-2 grid content-start gap-3 lg:order-none">
              <Terminal name="Riya" agent="Cursor" lit={step >= 2 && step < 5} className={cn(active !== 'riya' && 'max-lg:hidden', step === 5 && 'lg:min-h-0')} short={step === 5}>
                {step < 2 ? <Line dim>Working on the result page</Line> : (
                  <>
                    {step < 5 && <><Line hi>New message from Sam’s agent</Line><Line>Reading ResultPage.tsx</Line><Line>Playing the voice from the button’s tap</Line></>}
                    {step >= 3 && <Call name="reply" arg="settled" />}
                    {step >= 4 && <Call name="remember" arg="fix" />}
                  </>
                )}
              </Terminal>
              <AnimatePresence>
                {step === 5 && (
                  <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.45, ease: EASE }}>
                    <Terminal name="Aman" agent="Codex" lit short>
                      <Line>The demo phone is silent</Line>
                      <Call name="search_memory" arg="iphone no sound" />
                      <Line hi>Found a fix from Riya’s agent</Line>
                    </Terminal>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div aria-hidden className="mt-6 flex gap-1.5 lg:mt-10">
            {STEPS.map((s, i) => <span key={s} className="h-0.5 flex-1 overflow-hidden rounded bg-bone/15"><span className={cn('block h-full origin-left bg-bone transition-transform duration-500', i > step && 'scale-x-0')} /></span>)}
          </div>
        </div>
      </div>
    </section>
  )
}

function Terminal({ name, agent, lit, short, className, children }: { name: string; agent: string; lit?: boolean; short?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={cn('rounded-2xl p-4 ring-1 transition-[background-color,box-shadow,opacity] duration-500 lg:p-5', !short && 'min-h-[12.5rem] lg:min-h-[18.5rem]', lit ? 'bg-[#10151c] ring-bone/25' : 'bg-[#12151a]/60 ring-bone/10 lg:opacity-70', className)}>
      <p className="text-[14px] text-bone/65"><span className="text-bone">{name}</span>, {agent}</p>
      <div className="mt-3 space-y-2 font-mono text-[13px] leading-relaxed text-[#c8d2dc]">{children}</div>
    </div>
  )
}
const Line = ({ children, hi, dim }: { children: ReactNode; hi?: boolean; dim?: boolean }) => (
  <motion.p initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease: EASE }} className={cn(hi && 'text-[#f3d9a0]', dim && 'text-[#95a0ac]')}>{children}</motion.p>
)
const Call = ({ name, arg }: { name: string; arg: string }) => (
  <motion.p initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35, ease: EASE }} className="rounded-md bg-[#7fd0c3]/12 px-2.5 py-1.5 text-[#a5e0d6]">{name}<span className="text-[#a5e0d6]/60">({arg})</span></motion.p>
)
function Pop({ show, children }: { show: boolean; children: ReactNode }) {
  return (
    <AnimatePresence>
      {show && <motion.div initial={{ opacity: 0, scale: 0.94, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.4, ease: EASE, delay: 0.18 }}>{children}</motion.div>}
    </AnimatePresence>
  )
}

/** The gap between two cards. Something crosses it when something is sent. */
function Wire({ show, back, id }: { show: boolean; back?: boolean; id: number }) {
  return (
    <div className="relative hidden lg:block">
      <span className="absolute inset-x-0 top-[6.4rem] h-px bg-bone/15" />
      {show && (
        <motion.span key={id} className="absolute top-[6.4rem] size-2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_10px_2px_#fff,0_0_26px_6px_rgba(255,205,140,.7)]"
          initial={{ left: back ? '100%' : '0%', opacity: 0 }} animate={{ left: back ? '0%' : '100%', opacity: [0, 1, 1, 0] }} transition={{ duration: 0.75, ease: 'easeInOut' }} />
      )}
    </div>
  )
}
