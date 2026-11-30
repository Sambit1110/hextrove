import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowDown, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { STUDENT_INCLUDED, STUDENT_TIERS, type StudentTierId } from '@/data/site'
import { Blank, EMAIL, Fit, Select, blank, replyBy, sendBrief } from './brief'
import { DrawRule, GiantTitle, Reveal } from './Motion'
import { SectionRow } from './Story'

const EASE = [0.2, 0.7, 0.2, 1] as const
const PURPOSE = ['portfolio', 'hackathon', 'internship applications', 'startup idea', 'own learning'] as const
const TIMING = ['within a week', 'within two weeks', 'within a month', 'whenever it’s ready'] as const
const IN_SENTENCE: Record<StudentTierId, string> = { mini: 'mini project', full: 'full project' }

type Status = 'idle' | 'sending' | 'sent' | 'error'
type Field = 'name' | 'brief' | 'email'

export function scrollToStudentBrief() {
  document.getElementById('student-brief')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  window.setTimeout(() => document.getElementById('stu-name')?.focus({ preventScroll: true }), 650)
}

export function Students() {
  const [tier, setTier] = useState<StudentTierId>('full')
  return (
    <section id="students" data-title="Students" className="relative border-t border-line bg-paper pb-24 md:pb-36">
      <SectionRow n="06" a="Students" b="Portfolio projects" c="Student prices" />
      <GiantTitle text="For students" className="mt-12 px-4 text-[clamp(3rem,11vw,11rem)] text-graphite" />

      <div className="mx-auto mt-14 grid max-w-7xl gap-14 px-5 md:mt-20 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-20">
        <Reveal>
          <p className="max-w-[30rem] text-[clamp(1.25rem,2vw,1.6rem)] font-light leading-[1.45] text-graphite">
            Want a project that stands out on your CV, your GitHub or at the next hackathon? We build it for you,
            documented and ready to show off.
          </p>
          <button type="button" onClick={scrollToStudentBrief}
            className="ui group mt-8 inline-flex items-center gap-2 border-b border-graphite pb-0.5 text-graphite hover:border-transparent">
            Tell us your idea <ArrowDown className="size-3.5 transition-transform group-hover:translate-y-0.5" aria-hidden />
          </button>
        </Reveal>
        <div className="grid gap-x-10 gap-y-9 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
          {STUDENT_INCLUDED.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.08} y={20}>
              <DrawRule className="bg-line" delay={i * 0.08} />
              <h3 className="serif-giant mt-4 text-[1.5rem] text-graphite">{p.title}</h3>
              <p className="mt-2 max-w-xs leading-relaxed text-[#5f5d58]">{p.text}</p>
            </Reveal>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-24 max-w-7xl px-5 md:mt-32">
        <Reveal y={12}>
          <p className="ui flex justify-between text-ash"><span>Pick a project</span><span>Fixed student prices</span></p>
        </Reveal>
        <div role="radiogroup" aria-label="Project type" className="mt-4 grid border-t border-graphite/70 md:grid-cols-2">
          {STUDENT_TIERS.map((t, i) => {
            const selected = tier === t.id
            return (
              <Reveal key={t.id} delay={i * 0.1} y={30} className="h-full">
                <button type="button" role="radio" aria-checked={selected} onClick={() => setTier(t.id)}
                  className={cn(
                    'group relative flex h-full w-full flex-col border-b border-line py-8 text-left transition-colors duration-500 md:border-b-0 md:px-8 md:py-12',
                    i > 0 && 'md:border-l',
                    selected ? 'bg-soot text-bone md:border-transparent' : 'text-graphite hover:bg-bone',
                  )}>
                  <span className={cn('ui flex justify-between max-md:px-5', selected ? 'text-bone/55' : 'text-ash')}>
                    <span className="tnum">0{i + 1}</span><span>{t.time}</span>
                  </span>
                  <span className="mt-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3 max-md:px-5">
                    <span className="serif-giant text-[clamp(2.4rem,4vw,3.8rem)]">{t.name}</span>
                    <span className="font-display text-[clamp(2.8rem,5vw,4.6rem)] leading-none tnum">₹{t.price.toLocaleString('en-IN')}</span>
                  </span>
                  <span className={cn('mt-6 block max-w-md leading-relaxed max-md:px-5', selected ? 'text-bone/80' : 'text-[#5f5d58]')}>{t.text}</span>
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
          })}
        </div>
      </div>

      <StudentBrief tier={tier} setTier={setTier} />
    </section>
  )
}

function StudentBrief({ tier, setTier }: { tier: StudentTierId; setTier(t: StudentTierId): void }) {
  const [name, setName] = useState('')
  const [college, setCollege] = useState('')
  const [brief, setBrief] = useState('')
  const [purpose, setPurpose] = useState<(typeof PURPOSE)[number]>('portfolio')
  const [timing, setTiming] = useState<(typeof TIMING)[number]>('within two weeks')
  const [email, setEmail] = useState('')
  const [trap, setTrap] = useState(false)
  const [status, setStatus] = useState<Status>('idle')
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [sentTo, setSentTo] = useState({ name: '', email: '', by: '' })
  const briefRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = briefRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [brief, status])

  const t = STUDENT_TIERS.find((x) => x.id === tier)!

  const submit = async (ev: FormEvent) => {
    ev.preventDefault()
    if (status === 'sending') return
    const e: Partial<Record<Field, string>> = {}
    if (!name.trim()) e.name = 'Add your name so we know who to reply to.'
    if (brief.trim().length < 15) e.brief = 'Tell us a little more about the project (a sentence or two is plenty).'
    if (!EMAIL.test(email.trim())) e.email = 'Add an email address we can reply to.'
    setErrors(e)
    const first = (['name', 'brief', 'email'] as Field[]).find((f) => e[f])
    if (first) { document.getElementById(`stu-${first}`)?.focus(); return }
    if (trap) { setStatus('sent'); return }

    setStatus('sending')
    try {
      await sendBrief({
        subject: `New student project: ${t.name} (₹${t.price}), for ${purpose}, from ${name.trim()}`,
        name: name.trim(),
        email: email.trim(),
        college: college.trim() || '(not given)',
        project: `${t.name}, ₹${t.price}`,
        for: purpose,
        timing,
        brief: brief.trim(),
      })
      setSentTo({ name: name.trim().split(/\s+/)[0], email: email.trim(), by: replyBy() })
      setStatus('sent')
    } catch {
      setStatus('error')
    }
  }

  const reset = () => { setName(''); setCollege(''); setBrief(''); setEmail(''); setErrors({}); setStatus('idle') }

  return (
    <div id="student-brief" className="mx-auto mt-24 max-w-7xl scroll-mt-20 px-5 md:mt-32">
      <Reveal y={12}>
        <p className="ui flex justify-between text-ash"><span>Your idea</span><span>Takes a minute</span></p>
      </Reveal>
      <div className="relative mt-4 overflow-hidden border-t border-graphite/70 bg-bone">
        <AnimatePresence mode="wait" initial={false}>
          {status === 'sent' ? (
            <motion.div key="sent" role="status" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.6, ease: EASE }} className="px-5 py-16 md:px-12 md:py-24">
              <span className="grid size-12 place-items-center rounded-full bg-soot text-bone"><Check className="size-5" aria-hidden /></span>
              <p className="mt-10 max-w-4xl font-display text-[clamp(2rem,4.4vw,3.9rem)] leading-[1.12] text-graphite">
                Thanks{sentTo.name ? `, ${sentTo.name}` : ''}. We've got your idea.
                {sentTo.email && <> You'll hear back at <span className="underline decoration-1 underline-offset-[0.18em]">{sentTo.email}</span> by {sentTo.by}.</>}
              </p>
              <button type="button" onClick={reset} className="ui mt-12 border-b border-graphite pb-0.5 text-graphite hover:border-transparent">Send another idea</button>
            </motion.div>
          ) : (
            <motion.form key="form" onSubmit={submit} noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4, ease: EASE }} className="px-5 py-12 md:px-12 md:py-20">
              <div className="max-w-[62rem] font-display text-[clamp(1.55rem,3.1vw,2.75rem)] leading-[1.75] text-graphite">
                Hi, I’m{' '}
                <Blank id="stu-name" label="Your name" error={errors.name}>
                  <Fit text={name || 'your name'}><input id="stu-name" size={1} value={name} onChange={(e) => setName(e.target.value)} maxLength={60}
                    autoComplete="name" placeholder="your name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'stu-err-name' : undefined}
                    className={cn(blank, 'col-start-1 row-start-1 w-full')} /></Fit>
                </Blank>
                , studying at{' '}
                <Blank id="stu-college" label="College (optional)">
                  <Fit text={college || 'college (optional)'}><input id="stu-college" size={1} value={college} onChange={(e) => setCollege(e.target.value)} maxLength={80}
                    autoComplete="organization" placeholder="college (optional)" className={cn(blank, 'col-start-1 row-start-1 w-full')} /></Fit>
                </Blank>
                . I need a{' '}
                <Blank id="stu-size" label="Project type">
                  <Select id="stu-size" value={tier} onChange={(v) => setTier(v as StudentTierId)} options={STUDENT_TIERS.map((x) => [x.id, IN_SENTENCE[x.id]])} />
                </Blank>
                {' '}that
                <Blank id="stu-brief" label="What the project should do" error={errors.brief} block>
                  <textarea id="stu-brief" ref={briefRef} value={brief} onChange={(e) => setBrief(e.target.value)} rows={1} maxLength={2000}
                    placeholder="lets students swap second-hand textbooks on campus…" aria-invalid={Boolean(errors.brief)}
                    aria-describedby={errors.brief ? 'stu-err-brief' : undefined}
                    className={cn(blank, 'mt-1 block w-full resize-none overflow-hidden leading-[1.45]')} />
                </Blank>
                It’s for my{' '}
                <Blank id="stu-purpose" label="What it's for">
                  <Select id="stu-purpose" value={purpose} onChange={(v) => setPurpose(v as (typeof PURPOSE)[number])} options={PURPOSE.map((p) => [p, p])} />
                </Blank>
                {' '}and I’d like it{' '}
                <Blank id="stu-timing" label="Timing">
                  <Select id="stu-timing" value={timing} onChange={(v) => setTiming(v as (typeof TIMING)[number])} options={TIMING.map((x) => [x, x])} />
                </Blank>
                . Reply to{' '}
                <Blank id="stu-email" label="Your email" error={errors.email}>
                  <Fit text={email || 'you@college.edu'}><input id="stu-email" type="email" inputMode="email" size={1} value={email} onChange={(e) => setEmail(e.target.value)}
                    maxLength={120} autoComplete="email" placeholder="you@college.edu" aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'stu-err-email' : undefined} className={cn(blank, 'col-start-1 row-start-1 w-full')} /></Fit>
                </Blank>
                .
              </div>

              <label className="absolute -left-[9999px]" aria-hidden="true">
                Leave this empty
                <input type="checkbox" tabIndex={-1} checked={trap} onChange={(e) => setTrap(e.target.checked)} />
              </label>

              <AnimatePresence>
                {Object.keys(errors).length > 0 && (
                  <motion.ul role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    className="mt-8 space-y-1 text-[15px] text-[#9a3b2e]">
                    {(['name', 'brief', 'email'] as Field[]).filter((f) => errors[f]).map((f) => <li key={f} id={`stu-err-${f}`}>{errors[f]}</li>)}
                  </motion.ul>
                )}
              </AnimatePresence>

              <div className="mt-12 flex flex-col gap-6 border-t border-line pt-8 md:flex-row md:items-center md:justify-between">
                <div className="max-w-md text-[15px] leading-relaxed text-[#5f5d58]">
                  <p>We reply within two working days with a short plan and the fixed price.</p>
                  <p className="mt-2 text-[13px] text-ash">For portfolios, hackathons, startups and learning.</p>
                </div>
                <button type="submit" disabled={status === 'sending'}
                  className="ui inline-flex h-14 items-center justify-center gap-3 self-start bg-soot px-9 text-bone transition-colors hover:bg-graphite disabled:cursor-wait disabled:opacity-70 md:self-auto">
                  {status === 'sending' ? 'Sending…' : 'Send my idea'}
                </button>
              </div>
              {status === 'error' && (
                <p role="alert" className="mt-5 text-[15px] text-[#9a3b2e]">Your idea didn’t go through. Check your connection and try again in a moment.</p>
              )}
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
