import { useState } from 'react'
import { LIMITS, type Plan, type Proposal, type Room, type RoomView } from '../../worker/src/model'
import type { Act } from './api'
import { Answers } from './Decide'
import { ASK_PLAN } from './prompts'
import { Area, Button, CopyBlock, Dialog, Field, Input, Section } from './ui'

/** Goal and scope, as the team settled them. */
export function PlanSummary({ room, onPlan, onDecide }: { room: Room; onPlan(): void; onDecide(): void }) {
  return (
    <Section title="The plan" action={<div className="-mr-3 flex flex-wrap justify-end">{(!room.round || room.round.finishedAt) && <Button kind="quiet" onClick={onDecide}>Ask the team</Button>}<Button kind="quiet" onClick={onPlan}>{room.goal ? 'Plan again' : 'Make a plan'}</Button></div>}>
      {room.goal ? (
        <div className="space-y-4">
          <p className="text-[18px] leading-snug">{room.goal}</p>
          <Scope plan={room} />
        </div>
      ) : <p className="text-bone/60">No goal yet. Agree on one thing to show at the demo before anyone starts building.</p>}
      {room.goal && room.round?.finishedAt && (
        <details className="mt-4 text-[15px]">
          <summary className="cursor-pointer rounded py-1.5 text-bone/70 hover:text-bone">What we decided first</summary>
          <Answers room={room} round={room.round} className="mt-2" />
        </details>
      )}
    </Section>
  )
}

export function Agreement({ room, act }: { room: Room; act: Act }) {
  const [editing, setEditing] = useState(false)
  return (
    <Section title="How the parts fit" action={<Button kind="quiet" className="-mr-3" onClick={() => setEditing(true)}>{room.agreement.length ? 'Edit' : 'Add'}</Button>}>
      {room.agreement.length ? <AgreementList items={room.agreement} /> : <p className="text-bone/60">Agree what each part sends and receives now, so they work together later.</p>}
      {editing && <AgreementEditor room={room} act={act} onClose={() => setEditing(false)} />}
    </Section>
  )
}

function Scope({ plan }: { plan: Pick<Plan, 'inScope' | 'outOfScope'> }) {
  return (
    <div className="grid gap-4 text-[15px] leading-snug sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
      {plan.inScope.length > 0 && <div><h3 className="text-bone/60">We’re building</h3><ul className="mt-1 space-y-1">{plan.inScope.map((s) => <li key={s}>{s}</li>)}</ul></div>}
      {plan.outOfScope.length > 0 && <div><h3 className="text-bone/60">We’re not building</h3><ul className="mt-1 space-y-1 text-bone/60">{plan.outOfScope.map((s) => <li key={s}>{s}</li>)}</ul></div>}
    </div>
  )
}

function AgreementList({ items }: { items: Plan['agreement'] }) {
  return (
    <ul className="divide-y divide-bone/12 border-y border-bone/12">
      {items.map((a, i) => (
        <li key={i}>
          <details open={items.length <= 3} className="group text-[15px] leading-snug">
            <summary className="flex cursor-pointer list-none items-baseline justify-between gap-4 py-2.5 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0">{a.name}{(a.from || a.to) && <span className="text-bone/60">, {a.from || 'any part'} to {a.to || 'any part'}</span>}</span>
              <svg aria-hidden viewBox="0 0 10 6" className="w-2.5 shrink-0 text-bone/60 transition-transform group-open:rotate-180"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
            </summary>
            <code className="mb-3 block whitespace-pre-wrap break-words rounded-md bg-black/30 px-2.5 py-2 font-mono text-[13px] leading-relaxed text-bone/85">{a.shape}</code>
          </details>
        </li>
      ))}
    </ul>
  )
}

const EMPTY = { name: '', from: '', to: '', shape: '' }
function AgreementEditor({ room, act, onClose }: { room: Room; act: Act; onClose(): void }) {
  const [items, setItems] = useState<Plan['agreement']>(() => (room.agreement.length ? room.agreement.map(({ name, from, to, shape }) => ({ name, from, to, shape })) : [{ ...EMPTY }]))
  const set = (i: number, p: Partial<typeof EMPTY>) => setItems(items.map((a, j) => (j === i ? { ...a, ...p } : a)))
  const half = items.some((a) => !a.name.trim() !== !a.shape.trim())
  return (
    <Dialog title="How the parts fit" onClose={onClose}>
      <form onSubmit={async (e) => { e.preventDefault(); if (await act({ type: 'setAgreement', items })) onClose() }} className="space-y-6">
        {items.map((a, i) => (
          <fieldset key={i} className="space-y-3 border-t border-bone/12 pt-4">
            <legend className="sr-only">Connection {i + 1}</legend>
            <Field label="What passes between them">{(id) => <Input id={id} placeholder="Create booking" maxLength={LIMITS.title} value={a.name} onChange={(e) => set(i, { name: e.target.value })} />}</Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="From">{(id) => <Input id={id} placeholder="Booking page" maxLength={LIMITS.title} value={a.from} onChange={(e) => set(i, { from: e.target.value })} />}</Field>
              <Field label="To">{(id) => <Input id={id} placeholder="Database" maxLength={LIMITS.title} value={a.to} onChange={(e) => set(i, { to: e.target.value })} />}</Field>
            </div>
            <Field label="The exact form">{(id) => <Area id={id} rows={3} className="font-mono text-[14px]" placeholder={'POST /bookings { slot, name }\nreturns { id }'} maxLength={LIMITS.text} value={a.shape} onChange={(e) => set(i, { shape: e.target.value })} />}</Field>
            <Button kind="quiet" className="-ml-3" onClick={() => setItems(items.filter((_, j) => j !== i))}>Remove this one</Button>
          </fieldset>
        ))}
        <Button onClick={() => setItems([...items, { ...EMPTY }])} disabled={items.length >= LIMITS.agreements}>Add another</Button>
        <div className="flex flex-wrap items-center gap-3 border-t border-bone/12 pt-5">
          <Button type="submit" kind="main" disabled={half}>Save agreement</Button>
          {half && <p className="text-sm text-bone/70">Each one needs a name and its exact form.</p>}
        </div>
      </form>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ making one */

export function PlanMaker({ view, act, draftPlan, onClose }: { view: RoomView; act: Act; draftPlan(): Promise<boolean>; onClose(): void }) {
  const { room, aiPlanning } = view
  const [brief, setBrief] = useState(room.brief)
  const [goal, setGoal] = useState(room.goal)
  const [busy, setBusy] = useState(false)
  const left = LIMITS.aiPlans - room.aiPlansUsed
  const save = async () => brief === room.brief || act({ type: 'editRoom', brief })
  const draft = async () => {
    setBusy(true)
    const ok = await save() && await draftPlan()
    setBusy(false)
    if (ok) onClose()
  }
  return (
    <Dialog title="Make a plan" onClose={onClose}>
      <div className="space-y-6">
        <Field label="What are you working on?" hint="Paste the problem statement, the rules and how it’s judged. Add any idea you already have.">
          {(id, h) => <Area id={id} aria-describedby={h} rows={7} maxLength={LIMITS.brief} value={brief} onChange={(e) => setBrief(e.target.value)} onBlur={() => void save()} />}
        </Field>

        {aiPlanning && (
          <div>
            <Button kind="main" disabled={busy || left <= 0 || !brief.trim()} onClick={() => void draft()}>{busy ? 'Drafting, about a minute' : 'Draft a plan with AI'}</Button>
            <p className="mt-2 text-sm text-bone/60">{left > 0 ? `${left} of ${LIMITS.aiPlans} left for this room.` : 'This room has used all its AI drafts.'} Sends the brief, decisions, and your team’s names and skills to Anthropic’s Claude.</p>
          </div>
        )}

        <div>
          <h3 className="text-[17px]">{aiPlanning ? 'Or ask your coding agent' : 'Ask your coding agent'}</h3>
          <p className="mb-3 mt-1 text-[15px] text-bone/70">Once it’s connected, give it this. Its plan shows up here for the team to accept.</p>
          <CopyBlock text={ASK_PLAN} label="Message for your coding agent" />
        </div>

        <form onSubmit={async (e) => { e.preventDefault(); if (await act({ type: 'editRoom', goal, brief })) onClose() }}>
          <h3 className="text-[17px]">Or write it yourselves</h3>
          <div className="mt-2"><Field label="What will you show at the demo?">{(id) => <Input id={id} maxLength={LIMITS.text} value={goal} onChange={(e) => setGoal(e.target.value)} />}</Field></div>
          <Button type="submit" className="mt-3" disabled={!goal.trim()}>Save goal</Button>
        </form>
      </div>
    </Dialog>
  )
}

const plain = 'min-h-11 rounded-full border border-graphite/40 px-5 transition-colors hover:border-soot'

/** A plan waiting for the team. Nothing reaches the board until a person accepts it. */
export function PlanReview({ proposal, room, warnings, act }: { proposal: Proposal; room: Room; warnings: string[]; act: Act }) {
  const [busy, setBusy] = useState(false)
  const [sure, setSure] = useState(false)
  const { plan } = proposal
  const who = room.members.find((m) => m.id === proposal.by.memberId)?.name
  const owners = [...room.members.map((m) => m.name), '']
  const replaces = room.tasks.filter((t) => t.status === 'todo').length
  const accept = async () => { setBusy(true); await act({ type: 'acceptPlan', at: proposal.at }); setBusy(false) }
  return (
    <section aria-label="Suggested plan" className="rounded-2xl bg-bone p-5 text-soot sm:p-8">
      <p className="text-[15px] text-graphite">{proposal.source === 'hextrove' ? 'A suggested plan' : `A plan suggested by ${who ? `${who}’s` : 'a'} coding agent`}. Read it together before you accept it.</p>
      <h2 className="mt-2 max-w-[52rem] font-display text-[clamp(1.5rem,2.6vw,2rem)] leading-[1.15]">{plan.goal}</h2>

      {warnings.length > 0 && (
        <div className="mt-5 rounded-lg bg-[#f3dfb2] px-4 py-3 text-[15px]">
          <p>Talk about this first:</p>
          <ul className="mt-1 list-disc pl-5">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </div>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {owners.map((name) => {
          const mine = plan.tasks.map((t, i) => ({ t, i })).filter(({ t }) => t.owner === name)
          if (!mine.length) return null
          return (
            <div key={name || 'free'}>
              <h3 className="text-[17px] font-medium">{name || 'Free to take'}</h3>
              <ul className="mt-2 space-y-3">
                {mine.map(({ t, i }) => (
                  <li key={i} className="text-[15px] leading-snug">
                    {t.title}
                    {t.detail && <span className="mt-0.5 block text-graphite/85">{t.detail}</span>}
                    {t.dependsOn.length > 0 && <span className="mt-0.5 block text-sm text-ash">Waits for {t.dependsOn.map((d) => plan.tasks[d].title).join(', ')}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>

      <div className="mt-7 grid gap-6 border-t border-line pt-6 text-[15px] leading-snug md:grid-cols-2">
        {plan.inScope.length > 0 && <div><h3 className="font-medium">You’re building</h3><ul className="mt-1 space-y-1">{plan.inScope.map((s) => <li key={s}>{s}</li>)}</ul></div>}
        {plan.outOfScope.length > 0 && <div><h3 className="font-medium">You’re not building</h3><ul className="mt-1 space-y-1 text-graphite/85">{plan.outOfScope.map((s) => <li key={s}>{s}</li>)}</ul></div>}
      </div>

      {plan.agreement.length > 0 && (
        <div className="mt-7 border-t border-line pt-6 text-[15px]">
          <h3 className="font-medium">How the parts fit</h3>
          <ul className="mt-2 gap-x-6 md:columns-2 xl:columns-3">
            {plan.agreement.map((a, i) => (
              <li key={i} className="mb-4 break-inside-avoid">{a.name}{(a.from || a.to) && <span className="text-graphite/85">, {a.from || 'any part'} to {a.to || 'any part'}</span>}
                <code className="mt-1 block whitespace-pre-wrap break-words rounded-md bg-soot/[.07] px-2.5 py-2 font-mono text-[13px]">{a.shape}</code>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* stays in reach while you read a long plan */}
      <div className="sticky bottom-[var(--bar,0px)] -mx-5 -mb-5 mt-7 flex flex-wrap items-center gap-3 rounded-b-2xl border-t border-line bg-bone px-5 py-4 sm:-mx-8 sm:-mb-8 sm:px-8">
        <button type="button" disabled={busy} onClick={() => void accept()} className="min-h-11 rounded-full bg-soot px-6 text-bone transition-colors hover:bg-black disabled:opacity-50">Accept plan</button>
        {sure ? (
          <span role="group" aria-label="Throw this plan away?" className="flex flex-wrap items-center gap-2 text-[15px]">
            <span className="px-1">Throw this plan away for everyone?</span>
            <button type="button" autoFocus onClick={() => void act({ type: 'dismissPlan' })} className={plain}>Throw away</button>
            <button type="button" onClick={() => setSure(false)} className={plain}>Keep it</button>
          </span>
        ) : <button type="button" onClick={() => setSure(true)} className={plain}>Dismiss</button>}
        {!sure && replaces > 0 && <p className="text-sm text-graphite">Replaces {replaces === 1 ? 'the 1 task' : `the ${replaces} tasks`} nobody has started. Work under way stays.</p>}
      </div>
    </section>
  )
}
