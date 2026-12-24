import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { LIMITS, hasAnswered, leading, tied, votesFor, votesNeeded, wanted, type Member, type Question, type Room, type RoomView, type Round } from '../../worker/src/model'
import { cn } from '@/lib/utils'
import type { Act } from './api'
import { ASK_PLAN, ASK_QUESTIONS } from './prompts'
import { STANDARD } from './starters'
import { Area, Button, CopyBlock, Dialog, Field } from './ui'

const names = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const input = 'min-h-11 w-full min-w-0 rounded-lg border border-graphite/35 bg-white/50 px-3.5 text-[16px] text-soot placeholder:text-ash focus:border-soot focus:outline-none'
const dark = 'min-h-11 rounded-full bg-soot px-6 text-bone transition-colors hover:bg-black disabled:cursor-default disabled:opacity-45'
const light = 'min-h-11 rounded-full border border-graphite/40 px-5 transition-colors hover:border-soot disabled:cursor-default disabled:opacity-45'

/** The questions everyone answers before there's a plan, then the features people want. Each person goes at their own pace. */
export function Decide({ room, round, you, act }: { room: Room; round: Round; you: string; act: Act }) {
  const last = round.questions.length
  const [step, setStep] = useState(() => { const i = round.questions.findIndex((q) => !q.votes[you]); return i < 0 ? last : i })
  const top = useRef<HTMLElement>(null)
  const go = (to: number) => {
    setStep(to)
    // on a phone the next question would otherwise start above the screen
    if ((top.current?.getBoundingClientRect().top ?? 0) < 0) top.current?.scrollIntoView()
  }
  // your choice shows at once, without waiting for the room to save it
  const [saving, setSaving] = useState<Record<string, number[] | undefined>>({})
  const mine = (x: Question) => saving[x.id] ?? x.votes[you] ?? []
  const pick = async (x: Question, options: number[]) => {
    setSaving((s) => ({ ...s, [x.id]: options }))
    await act({ type: 'vote', questionId: x.id, options })
    setSaving((s) => (s[x.id] === options ? { ...s, [x.id]: undefined } : s))
  }
  const waiting = room.members.filter((m) => !hasAnswered(round, m.id))
  const q = round.questions[step]
  const done = (i: number) => (i < last ? mine(round.questions[i]).length > 0 : round.features.some((f) => f.votes.includes(you)))
  return (
    <section ref={top} aria-label="Decide what to build" className="scroll-mt-4 rounded-2xl bg-bone p-5 text-soot sm:p-8">
      <nav aria-label="Questions" className="-my-2 flex gap-1.5">
        {[...round.questions, null].map((x, i) => (
          <button key={x?.id ?? 'features'} type="button" onClick={() => go(i)} aria-current={i === step ? 'step' : undefined}
            aria-label={`${x ? `Question ${i + 1}` : 'Features'}${done(i) ? ', answered' : ''}`} className="group flex-1 py-5">
            <span className={cn('block rounded-full transition-all', i === step ? 'h-1.5 bg-soot' : cn('h-1 group-hover:bg-graphite', done(i) ? 'bg-graphite/70' : 'bg-line'))} />
          </button>
        ))}
      </nav>

      {q
        ? <Ask key={q.id} q={q} mine={mine(q)} at={step} of={last} room={room} you={you} act={act} onPick={(options) => void pick(q, options)} />
        : <Features room={room} round={round} you={you} act={act} />}

      <div className="mt-7 flex flex-wrap items-center gap-3">
        {step > 0 && <button type="button" className={light} onClick={() => go(step - 1)}>Back</button>}
        {q && <button type="button" className={mine(q).length ? dark : light} onClick={() => go(step + 1)}>{mine(q).length ? (step + 1 === last ? 'Next: features' : 'Next question') : 'Skip for now'}</button>}
        <p role="status" className="text-[15px] text-graphite">
          {waiting.length === 0 ? 'Everyone has answered.' : waiting.length === room.members.length ? '' : `Still answering: ${names(waiting.map((m) => (m.id === you ? 'you' : m.name)))}.`}
        </p>
      </div>

      {!q && <Finish room={room} round={round} you={you} waiting={waiting} act={act} />}
    </section>
  )
}

function Ask({ q, mine, at, of, room, you, act, onPick }: { q: Question; mine: number[]; at: number; of: number; room: Room; you: string; act: Act; onPick(options: number[]): void }) {
  const [own, setOwn] = useState('')
  const toggle = (i: number) => onPick(q.many ? (mine.includes(i) ? mine.filter((x) => x !== i) : [...mine, i]) : [i])
  const add = async (e: FormEvent) => {
    e.preventDefault()
    if (own.trim() && await act({ type: 'addOption', questionId: q.id, label: own })) setOwn('')
  }
  const who = (i: number) => votesFor(q, i).map((id) => (id === you ? 'You' : room.members.find((m) => m.id === id)?.name)).filter((x) => x !== undefined)
  return (
    <>
      <fieldset className="mt-4">
        <legend>
          <span className="block text-[15px] text-graphite">Question {at + 1} of {of}{q.many && '. Pick as many as you like'}</span>
          <span className="mt-2 block max-w-[48rem] font-display text-[clamp(1.5rem,2.6vw,2rem)] leading-[1.15]">{q.text}</span>
          {q.why && <span className="mt-2 block max-w-[42rem] text-[16px] leading-relaxed text-graphite">{q.why}</span>}
        </legend>
        <div className="mt-5 grid gap-2.5 md:grid-cols-2">
          {q.options.map((o, i) => {
            const on = mine.includes(i)
            const voters = mine.length ? who(i) : []
            return (
              <label key={i} className={cn('flex cursor-pointer gap-3 rounded-xl border px-4 py-3.5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-soot', on ? 'border-soot bg-soot text-bone' : 'border-graphite/25 hover:border-soot')}>
                <input type={q.many ? 'checkbox' : 'radio'} name={q.id} checked={on} onChange={() => toggle(i)} className={cn('mt-1 size-4 shrink-0', on ? 'accent-bone' : 'accent-soot')} />
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-[17px] leading-snug">{o.label}</span>
                  {o.note && <span className={cn('mt-1 block break-words text-[15px] leading-snug', on ? 'text-bone/80' : 'text-graphite')}>{o.note}</span>}
                  {voters.length > 0 && <span className={cn('mt-2 block text-sm', on ? 'text-bone' : 'text-soot')}>{names(voters)}</span>}
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>
      {q.options.length < LIMITS.options && (
        <form onSubmit={(e) => void add(e)} className="mt-3 flex gap-2 md:max-w-[50%] md:pr-1">
          <input aria-label="Your own answer" placeholder="Something else" maxLength={LIMITS.title} value={own} onChange={(e) => setOwn(e.target.value)} className={input} />
          <button type="submit" disabled={!own.trim()} className={cn(light, 'shrink-0')}>Add</button>
        </form>
      )}
      <p className="mt-3 text-sm text-graphite">{mine.length ? 'You can change your answer until the round is finished.' : 'You’ll see what the others picked once you’ve answered.'}</p>
    </>
  )
}

function Features({ room, round, you, act }: { room: Room; round: Round; you: string; act: Act }) {
  const [text, setText] = useState('')
  const lead = room.members.find((m) => m.id === you)?.lead
  const add = async (e: FormEvent) => {
    e.preventDefault()
    if (text.trim() && await act({ type: 'addFeature', text })) setText('')
  }
  const need = votesNeeded(room)
  return (
    <div className="mt-4">
      <h2 className="font-display text-[clamp(1.5rem,2.6vw,2rem)] leading-[1.15]">Is there a feature you really want?</h2>
      <p className="mt-2 max-w-[42rem] text-[16px] leading-relaxed text-graphite">Optional. Add your own and vote for other people’s. {need > 1 ? `Anything with ${need} votes or more goes in the plan. The rest waits until there’s time.` : 'What you add goes in the plan.'}</p>
      <form onSubmit={(e) => void add(e)} className="mt-5 flex max-w-[42rem] gap-2">
        <input aria-label="A feature you want" placeholder="Works without internet" maxLength={LIMITS.question} value={text} onChange={(e) => setText(e.target.value)} className={input} />
        <button type="submit" disabled={!text.trim()} className={cn(light, 'shrink-0')}>Add</button>
      </form>
      {round.features.length > 0 && (
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {[...round.features].sort((a, b) => b.votes.length - a.votes.length).map((f) => {
            const on = f.votes.includes(you)
            const by = room.members.find((m) => m.id === f.by.memberId)
            return (
              <li key={f.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
                <div className="min-w-0 flex-1 basis-60">
                  <p className="break-words text-[17px] leading-snug">{f.text}</p>
                  <p className="text-sm text-graphite">
                    From {by?.id === you ? 'you' : by?.name ?? 'someone who left'}, {f.votes.length} {f.votes.length === 1 ? 'vote' : 'votes'}{wanted(room, f) && ', goes in the plan'}
                    {(by?.id === you || lead) && <button type="button" onClick={() => void act({ type: 'removeFeature', featureId: f.id })} aria-label={`Remove: ${f.text}`} className="ml-2 rounded px-1.5 py-0.5 underline underline-offset-2 hover:text-soot">Remove</button>}
                  </p>
                </div>
                <button type="button" aria-pressed={on} onClick={() => void act({ type: 'voteFeature', featureId: f.id, on: !on })} aria-label={`Vote for: ${f.text}`}
                  className={cn('min-h-10 w-24 rounded-full border text-[15px] transition-colors', on ? 'border-soot bg-soot text-bone hover:bg-black' : 'border-graphite/40 hover:border-soot')}>{on ? 'Voted' : 'Vote'}</button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function Finish({ room, round, you, waiting, act }: { room: Room; round: Round; you: string; waiting: Member[]; act: Act }) {
  const [picks, setPicks] = useState<Record<string, number>>({})
  const [sure, setSure] = useState(false)
  const lead = room.members.find((m) => m.lead)
  const ties = round.questions.filter(tied)
  const none = round.questions.every((q) => !leading(q).length)
  // a vote can move after a tie was settled, so only count picks that are still at the top
  const ready = !none && ties.every((q) => leading(q).includes(picks[q.id]))
  if (lead?.id !== you) return <p className="mt-6 border-t border-line pt-5 text-[15px] text-graphite">When everyone’s done, {lead?.name ?? 'the person who started the room'} finishes the round and the answers are saved for every agent.</p>
  return (
    <div className="mt-6 border-t border-line pt-5">
      {ties.map((q) => (
        <fieldset key={q.id} className="mb-5">
          <legend className="text-[16px]">It’s a tie, so you choose: {q.text}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {leading(q).map((i) => (
              <label key={i} className={cn('flex min-h-10 cursor-pointer items-center rounded-full border px-4 text-[15px] transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-soot', picks[q.id] === i ? 'border-soot bg-soot text-bone' : 'border-graphite/40 hover:border-soot')}>
                <input type="radio" name={`tie-${q.id}`} checked={picks[q.id] === i} onChange={() => setPicks({ ...picks, [q.id]: i })} className="sr-only" />{q.options[i].label}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={!ready} className={dark} onClick={() => void act({ type: 'finishRound', picks: ties.map((q) => ({ questionId: q.id, option: picks[q.id] })) })}>Finish and save the answers</button>
        {sure
          ? <span className="flex flex-wrap items-center gap-2 text-[15px]">Everyone’s answers will be lost. <button type="button" className={light} onClick={() => void act({ type: 'clearRound' })}>Delete questions</button><button type="button" className={light} onClick={() => setSure(false)}>Keep them</button></span>
          : <button type="button" className="min-h-11 px-3 text-[15px] text-graphite underline max-sm:-ml-3 underline-offset-4 hover:text-soot" onClick={() => setSure(true)}>Delete these questions</button>}
      </div>
      {none && <p className="mt-3 text-sm text-graphite">You can finish once someone has answered a question.</p>}
      {waiting.length > 0 && !none && <p className="mt-3 text-sm text-graphite">{names(waiting.map((m) => (m.id === you ? 'You' : m.name)))} {waiting.length === 1 && waiting[0].id !== you ? 'hasn’t' : 'haven’t'} answered everything yet. You can finish anyway.</p>}
    </div>
  )
}

/** Between the answers and the plan: what was settled, and what to do next. */
export function Decided({ room, round }: { room: Room; round: Round }) {
  return (
    <section aria-label="What you decided" className="rounded-2xl bg-bone p-5 text-soot sm:p-8">
      <h2 className="font-display text-[clamp(1.5rem,2.6vw,2rem)] leading-[1.15]">You’ve decided what to build</h2>
      <Answers room={room} round={round} className="mt-5 gap-x-10 gap-y-4 md:columns-2" />
      <div className="mt-6 border-t border-line pt-5">
        <p className="max-w-[42rem] text-[16px] leading-relaxed">Next, one person gives their agent this message. It turns these answers into a plan with tasks for everyone, and you accept it here.</p>
        <div className="mt-3 rounded-lg bg-[#211f1d] text-bone"><CopyBlock text={ASK_PLAN} label="Message for your coding agent" /></div>
      </div>
    </section>
  )
}

export function Answers({ room, round, className }: { room: Room; round: Round; className?: string }) {
  const settled = round.questions.filter((q) => q.chosen.length)
  const inPlan = round.features.filter((f) => wanted(room, f))
  const row = (key: string, title: string, answer: ReactNode) => <div key={key} className="mb-4 break-inside-avoid"><dt className="text-[15px] opacity-75">{title}</dt><dd className="text-[17px] leading-snug">{answer}</dd></div>
  return (
    <dl className={className}>
      {settled.map((q) => row(q.id, q.text, q.chosen.map((i) => q.options[i].label).join(', ')))}
      {inPlan.length > 0 && row('features', 'Features you want', inPlan.map((f) => f.text).join(', '))}
    </dl>
  )
}

/** Starting a round: from the team's own problem statement, or with the standard questions. */
export function DecideStart({ view, act, onConnect, onClose }: { view: RoomView; act: Act; onConnect(): void; onClose(): void }) {
  const { room, you } = view
  const [brief, setBrief] = useState(room.brief)
  const connected = !!room.members.find((m) => m.id === you)?.agentSeenAt
  const save = async () => brief === room.brief || act({ type: 'editRoom', brief })
  return (
    <Dialog title="Decide what to build" onClose={onClose}>
      <div className="space-y-6">
        <p className="text-[16px] leading-relaxed text-bone/80">Everyone answers the same few questions from their own screen, then adds features they want. The answers become the plan.</p>
        <Field label="Your problem statement" hint="Paste it with the rules and how it’s judged. The more there is, the better the questions.">
          {(id, h) => <Area id={id} aria-describedby={h} rows={6} maxLength={LIMITS.brief} value={brief} onChange={(e) => setBrief(e.target.value)} onBlur={() => void save()} />}
        </Field>
        <div>
          <h3 className="text-[17px]">Let your agent write the questions</h3>
          <p className="mb-3 mt-1 text-[15px] text-bone/70">{connected ? 'Give it this message. The questions appear here for everyone.' : 'Connect it first, then give it this message. The questions appear here for everyone.'}</p>
          {!connected && <Button className="mb-3" onClick={onConnect}>Connect agent</Button>}
          <CopyBlock text={ASK_QUESTIONS} label="Message for your coding agent" />
        </div>
        <div>
          <h3 className="text-[17px]">Or start with ours</h3>
          <p className="mb-3 mt-1 text-[15px] text-bone/70">{STANDARD.length} questions that suit most hackathons. They don’t know your problem statement.</p>
          <Button onClick={async () => { if (await save() && await act({ type: 'askTeam', questions: STANDARD })) onClose() }}>Use these questions</Button>
        </div>
      </div>
    </Dialog>
  )
}
