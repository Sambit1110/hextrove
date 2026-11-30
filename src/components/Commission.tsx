import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowDown, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { COMMISSION_FORM_KEY, PROMISES, TIERS, type TierId } from '@/data/site'
import { DrawRule, GiantTitle, Reveal } from './Motion'
import { SectionRow } from './Story'

const EASE = [0.2, 0.7, 0.2, 1] as const

const BUDGETS = ['₹1,499 to ₹2,599', '₹2,599 to ₹3,999', '₹3,999 or more', 'not sure yet'] as const
const TIMING = ['as soon as possible', 'within a month', 'within three months', 'whenever it’s ready'] as const
/** How each size reads inside the sentence: "We need a ___ that…" */
const IN_SENTENCE: Record<TierId, string> = { tool: 'small tool', desktop: 'desktop app', everywhere: 'desktop and mobile app' }
const BUDGET_FOR: Record<TierId, (typeof BUDGETS)[number]> = {
  tool: '₹1,499 to ₹2,599', desktop: '₹2,599 to ₹3,999', everywhere: '₹3,999 or more',
}

type Status = 'idle' | 'sending' | 'sent' | 'error'
type Field = 'name' | 'email' | 'brief'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Two working days from now, as a weekday name: the promise we make on the confirmation. */
function replyBy(now = new Date()) {
  const d = new Date(now)
  let added = 0
  while (added < 2) {
    d.setDate(d.getDate() + 1)
    if (d.getDay() !== 0 && d.getDay() !== 6) added++
  }
  return d.toLocaleDateString('en-GB', { weekday: 'long' })
}

export function scrollToBrief() {
  document.getElementById('brief')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  window.setTimeout(() => document.getElementById('brief-name')?.focus({ preventScroll: true }), 650)
}

export function Commission() {
  const [tier, setTier] = useState<TierId>('desktop')
  const [budget, setBudget] = useState<(typeof BUDGETS)[number]>(BUDGET_FOR.desktop)

  const pick = (id: TierId) => {
    setTier(id)
    setBudget(BUDGET_FOR[id])
  }

  return (
    <section id="commission" data-title="Commission" className="relative border-t border-line bg-bone pb-24 md:pb-36">
      <SectionRow n="05" a="Commission" b="Built with our AI" c="Quote in 48 hours" />
      <GiantTitle text="Made to order" className="mt-12 px-4 text-[clamp(3rem,11vw,11rem)] text-graphite" />

      {/* intro + promises */}
      <div className="mx-auto mt-14 grid max-w-7xl gap-14 px-5 md:mt-20 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20">
        <Reveal>
          <p className="max-w-[30rem] text-[clamp(1.25rem,2vw,1.6rem)] font-light leading-[1.45] text-graphite">
            The ideas board is free and public. When you need something built now, for your team or your business,
            we build it for you with our AI: fast, private, at a fixed price, and the code is yours to keep.
          </p>
          <button type="button" onClick={scrollToBrief}
            className="ui group mt-8 inline-flex items-center gap-2 border-b border-graphite pb-0.5 text-graphite hover:border-transparent">
            Write a brief <ArrowDown className="size-3.5 transition-transform group-hover:translate-y-0.5" aria-hidden />
          </button>
        </Reveal>
        <div className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
          {PROMISES.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.08} y={20}>
              <DrawRule className="bg-line" delay={i * 0.08} />
              <h3 className="serif-giant mt-4 text-[1.65rem] text-graphite">{p.title}</h3>
              <p className="mt-2 max-w-xs leading-relaxed text-[#5f5d58]">{p.text}</p>
            </Reveal>
          ))}
        </div>
      </div>

      {/* tiers */}
      <div className="mx-auto mt-24 max-w-7xl px-5 md:mt-32">
        <Reveal y={12}>
          <p className="ui flex justify-between text-ash"><span>Pick a size</span><span>Starting prices, fixed after we talk</span></p>
        </Reveal>
        <div role="radiogroup" aria-label="Project size" className="mt-4 grid border-t border-graphite/70 md:grid-cols-3">
          {TIERS.map((t, i) => (
            <Tier key={t.id} t={t} i={i} selected={tier === t.id} onPick={() => pick(t.id)} />
          ))}
        </div>
      </div>

      {/* the brief */}
      <Brief tier={tier} setTier={pick} budget={budget} setBudget={setBudget} />
    </section>
  )
}

function Tier({ t, i, selected, onPick }: { t: (typeof TIERS)[number]; i: number; selected: boolean; onPick(): void }) {
  return (
    <Reveal delay={i * 0.1} y={30} className="h-full">
      <button type="button" role="radio" aria-checked={selected} onClick={onPick}
        className={cn(
          'group relative flex h-full w-full flex-col border-b border-line px-0 py-8 text-left transition-colors duration-500 md:border-b-0 md:px-7 md:py-10',
          i > 0 && 'md:border-l',
          selected ? 'bg-soot text-bone md:border-transparent' : 'text-graphite hover:bg-paper',
        )}>
        <span className={cn('ui flex justify-between px-0 transition-colors', selected ? 'text-bone/55' : 'text-ash', 'max-md:px-5')}>
          <span className="tnum">0{i + 1}</span><span>{t.time}</span>
        </span>
        <span className="serif-giant mt-8 block text-[clamp(2.2rem,3.4vw,3.2rem)] max-md:px-5">{t.name}</span>
        <span className="mt-5 flex items-baseline gap-2 max-md:px-5">
          <span className={cn('ui', selected ? 'text-bone/55' : 'text-ash')}>From</span>
          <span className="font-display text-[clamp(2.6rem,4.4vw,4rem)] leading-none tnum">₹{t.from.toLocaleString('en-IN')}</span>
        </span>
        <span className={cn('mt-6 block max-w-xs leading-relaxed max-md:px-5', selected ? 'text-bone/80' : 'text-[#5f5d58]')}>{t.text}</span>
        <span className={cn('mt-3 block text-sm italic max-md:px-5', selected ? 'text-bone/50' : 'text-ash')}>{t.examples}</span>
        <span className="mt-auto flex items-center gap-2 pt-10 max-md:px-5">
          <span className={cn('grid size-5 place-items-center rounded-full border transition-colors', selected ? 'border-bone bg-bone text-soot' : 'border-graphite/40')}>
            {selected && <Check className="size-3" aria-hidden />}
          </span>
          <span className="ui">{selected ? 'Selected' : 'Choose'}</span>
        </span>
      </button>
    </Reveal>
  )
}

/* ------------------------------------------------------------------ the brief, written as a sentence */

function Brief({ tier, setTier, budget, setBudget }: {
  tier: TierId; setTier(t: TierId): void
  budget: (typeof BUDGETS)[number]; setBudget(b: (typeof BUDGETS)[number]): void
}) {
  const [name, setName] = useState('')
  const [company, setCompany] = useState('')
  const [brief, setBrief] = useState('')
  const [timing, setTiming] = useState<(typeof TIMING)[number]>('within a month')
  const [email, setEmail] = useState('')
  const [trap, setTrap] = useState(false)
  const [status, setStatus] = useState<Status>('idle')
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [sentTo, setSentTo] = useState({ name: '', email: '', by: '' })
  const briefRef = useRef<HTMLTextAreaElement>(null)

  // grow the description with its text so the sentence never scrolls inside a box
  useEffect(() => {
    const el = briefRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [brief, status])

  const tierName = TIERS.find((t) => t.id === tier)!.name

  const validate = () => {
    const e: Partial<Record<Field, string>> = {}
    if (!name.trim()) e.name = 'Add your name so we know who to reply to.'
    if (brief.trim().length < 15) e.brief = 'Tell us a little more about what it should do (a sentence or two is plenty).'
    if (!EMAIL.test(email.trim())) e.email = 'Add an email address we can send the quote to.'
    return e
  }

  const submit = async (ev: FormEvent) => {
    ev.preventDefault()
    if (status === 'sending') return
    const e = validate()
    setErrors(e)
    const first = (['name', 'brief', 'email'] as Field[]).find((f) => e[f])
    if (first) {
      document.getElementById(`brief-${first}`)?.focus()
      return
    }
    if (trap) { setStatus('sent'); return } // a bot filled the hidden box: pretend it worked
    if (!COMMISSION_FORM_KEY) { setStatus('error'); return }

    setStatus('sending')
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: COMMISSION_FORM_KEY,
          subject: `New commission: ${tierName}, ${budget}, from ${name.trim()}${company.trim() ? ` (${company.trim()})` : ''}`,
          from_name: 'Hextrove website',
          name: name.trim(),
          email: email.trim(),
          company: company.trim() || '(not given)',
          size: tierName,
          budget,
          timing,
          brief: brief.trim(),
          botcheck: false,
        }),
      })
      const json: { success?: boolean; message?: string } = await res.json().catch(() => ({}))
      // only an explicit "success: true" counts; anything unclear is shown as a failure
      if (!res.ok || json.success !== true) throw new Error(json.message || `HTTP ${res.status}`)
      setSentTo({ name: name.trim().split(/\s+/)[0], email: email.trim(), by: replyBy() })
      setStatus('sent')
    } catch {
      setStatus('error')
    }
  }

  const reset = () => {
    setName(''); setCompany(''); setBrief(''); setEmail(''); setErrors({}); setStatus('idle')
  }

  return (
    <div id="brief" className="mx-auto mt-24 max-w-7xl scroll-mt-20 px-5 md:mt-32">
      <Reveal y={12}>
        <p className="ui flex justify-between text-ash"><span>The brief</span><span>Takes a minute</span></p>
      </Reveal>
      <div className="relative mt-4 overflow-hidden border-t border-graphite/70 bg-paper">
        <AnimatePresence mode="wait" initial={false}>
          {status === 'sent' ? (
            <motion.div key="sent" role="status"
              initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="px-5 py-16 md:px-12 md:py-24">
              <span className="grid size-12 place-items-center rounded-full bg-soot text-bone"><Check className="size-5" aria-hidden /></span>
              <p className="mt-10 max-w-4xl font-display text-[clamp(2rem,4.4vw,3.9rem)] leading-[1.12] text-graphite">
                Thanks{sentTo.name ? `, ${sentTo.name}` : ''}. Your brief is with us.
                {sentTo.email && <> You’ll have a fixed quote at <span className="underline decoration-1 underline-offset-[0.18em]">{sentTo.email}</span> by {sentTo.by}.</>}
              </p>
              <button type="button" onClick={reset} className="ui mt-12 border-b border-graphite pb-0.5 text-graphite hover:border-transparent">Send another brief</button>
            </motion.div>
          ) : (
            <motion.form key="form" onSubmit={submit} noValidate aria-describedby="brief-help"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="px-5 py-12 md:px-12 md:py-20">
              <p id="brief-help" className="sr-only">Fill in the blanks in the sentence below. Name, a description and your email are required.</p>

              <div className="max-w-[62rem] font-display text-[clamp(1.55rem,3.1vw,2.75rem)] leading-[1.75] text-graphite">
                Hi, I’m{' '}
                <Blank id="brief-name" label="Your name" error={errors.name}>
                  <Fit text={name || 'your name'}><input id="brief-name" size={1} value={name} onChange={(e) => setName(e.target.value)} maxLength={60}
                    autoComplete="name" placeholder="your name" aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'err-name' : undefined}
                    className={cn(blank, 'col-start-1 row-start-1 w-full')} /></Fit>
                </Blank>
                {' '}from{' '}
                <Blank id="brief-company" label="Company (optional)">
                  <Fit text={company || 'company (optional)'}><input id="brief-company" size={1} value={company} onChange={(e) => setCompany(e.target.value)} maxLength={80}
                    autoComplete="organization" placeholder="company (optional)" className={cn(blank, 'col-start-1 row-start-1 w-full')} /></Fit>
                </Blank>
                . We need a{' '}
                <Blank id="brief-size" label="Project size">
                  <Select id="brief-size" value={tier} onChange={(v) => setTier(v as TierId)}
                    options={TIERS.map((t) => [t.id, IN_SENTENCE[t.id]])} />
                </Blank>
                {' '}that
                <Blank id="brief-brief" label="What it should do" error={errors.brief} block>
                  <textarea id="brief-brief" ref={briefRef} value={brief} onChange={(e) => setBrief(e.target.value)} rows={1} maxLength={2000}
                    placeholder="keeps track of our equipment loans and tells us who has what…"
                    aria-invalid={Boolean(errors.brief)} aria-describedby={errors.brief ? 'err-brief' : undefined}
                    className={cn(blank, 'mt-1 block w-full resize-none overflow-hidden leading-[1.45]')} />
                </Blank>
                Our budget is around{' '}
                <Blank id="brief-budget" label="Budget">
                  <Select id="brief-budget" value={budget} onChange={(v) => setBudget(v as (typeof BUDGETS)[number])}
                    options={BUDGETS.map((b) => [b, b])} />
                </Blank>
                {' '}and we’d like it{' '}
                <Blank id="brief-timing" label="Timing">
                  <Select id="brief-timing" value={timing} onChange={(v) => setTiming(v as (typeof TIMING)[number])}
                    options={TIMING.map((t) => [t, t])} />
                </Blank>
                . Reply to{' '}
                <Blank id="brief-email" label="Your email" error={errors.email}>
                  <Fit text={email || 'you@company.com'}><input id="brief-email" size={1} type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)}
                    maxLength={120} autoComplete="email" placeholder="you@company.com" aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'err-email' : undefined}
                    className={cn(blank, 'col-start-1 row-start-1 w-full')} /></Fit>
                </Blank>
                .
              </div>

              {/* hidden from people; bots fill it in */}
              <label className="absolute -left-[9999px]" aria-hidden="true">
                Leave this empty
                <input type="checkbox" tabIndex={-1} checked={trap} onChange={(e) => setTrap(e.target.checked)} />
              </label>

              <AnimatePresence>
                {Object.keys(errors).length > 0 && (
                  <motion.ul role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    className="mt-8 space-y-1 text-[15px] text-[#9a3b2e]">
                    {(['name', 'brief', 'email'] as Field[]).filter((f) => errors[f]).map((f) => (
                      <li key={f} id={`err-${f}`}>{errors[f]}</li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>

              <div className="mt-12 flex flex-col gap-6 border-t border-line pt-8 md:flex-row md:items-center md:justify-between">
                <p className="max-w-md text-[15px] leading-relaxed text-[#5f5d58]">
                  We reply within two working days with a fixed quote and a short plan. No sales call needed.
                  Your details are only used to reply to you.
                </p>
                <button type="submit" disabled={status === 'sending'}
                  className="ui inline-flex h-14 items-center justify-center gap-3 self-start bg-soot px-9 text-bone transition-colors hover:bg-graphite disabled:cursor-wait disabled:opacity-70 md:self-auto">
                  {status === 'sending' ? 'Sending…' : 'Send the brief'}
                </button>
              </div>
              {status === 'error' && (
                <p role="alert" className="mt-5 text-[15px] text-[#9a3b2e]">
                  Your brief didn’t go through. Check your connection and try again in a moment.
                </p>
              )}
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

/** Underlined blank in the sentence. Inputs inherit the serif size so they read as part of the text. */
const blank =
  'leading-[1.3] min-w-0 max-w-full appearance-none rounded-none border-0 border-b border-graphite/35 bg-transparent px-0 pb-0.5 font-display text-[1em] text-soot outline-none transition-colors placeholder:text-[#b3b0a9] hover:border-graphite focus:border-soot aria-[invalid=true]:border-[#9a3b2e]'

function Blank({ id, label, error, block, children }: { id: string; label: string; error?: string; block?: boolean; children: ReactNode }) {
  return (
    <span className={cn(block ? 'mb-2 block' : 'inline-block max-w-full align-baseline', error && 'text-[#9a3b2e]')}>
      <label htmlFor={id} className="sr-only">{label}</label>
      {children}
    </span>
  )
}

/** Sizes an input to its own text (or placeholder) with an invisible twin, so blanks never leave gaps. */
function Fit({ text, children }: { text: string; children: ReactNode }) {
  return (
    <span className="inline-grid max-w-full align-baseline">
      <span aria-hidden className="invisible col-start-1 row-start-1 overflow-hidden whitespace-pre pb-0.5 pr-[0.15em] font-display leading-[1.3]">{text}</span>
      {children}
    </span>
  )
}

/** A native select (keyboard, screen readers, phone pickers) laid invisibly over text that reads as part of the sentence. */
function Select({ id, value, onChange, options }: { id: string; value: string; onChange(v: string): void; options: [string, string][] }) {
  const label = options.find(([v]) => v === value)?.[1] ?? ''
  return (
    <span className="group relative inline-flex max-w-full items-baseline gap-[0.18em] leading-[1.3] border-b border-graphite/35 pb-0.5 text-soot transition-colors hover:border-graphite focus-within:border-soot has-[:focus-visible]:outline has-[:focus-visible]:outline-1 has-[:focus-visible]:outline-offset-4">
      <span aria-hidden>{label}</span>
      <svg aria-hidden viewBox="0 0 10 6" className="w-[0.42em] self-center text-graphite transition-transform group-hover:translate-y-[0.06em]">
        <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0 focus:outline-none">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </span>
  )
}
