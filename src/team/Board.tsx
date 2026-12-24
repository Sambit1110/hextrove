import { useRef, useState, type FormEvent } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { motion } from 'motion/react'
import { LIMITS, span, waitingFor, waitingOn, type Member, type Room, type Status, type Task } from '../../worker/src/model'
import { cn } from '@/lib/utils'
import { useCopy, type Act } from './api'
import { Compose } from './Messages'
import { goTo } from './go'
import { Quiet, TakeOver } from './TakeOver'
import { branchUrl } from './TeamCode'
import { carryOn, startTask } from './prompts'
import { Area, Button, Choice, Field, Input, Sure } from './ui'

const WORD: Record<Status, string> = { todo: 'Not started', working: 'Working', stuck: 'Stuck', done: 'Done' }
const AGENT_LIVE = 10 * 60_000

/** One lane per person: the question a team asks is "what is everyone doing?". */
export function Board({ room, you, now, act, open = null, onOpen }: { room: Room; you: string; now: number; act?: Act; open?: string | null; onOpen?(taskId: string | null): void }) {
  const [taking, setTaking] = useState<string | null>(null)
  const moving = room.tasks.find((t) => t.id === taking)
  const people = [...room.members].sort((a, b) => Number(b.id === you) - Number(a.id === you))
  const free = room.tasks.filter((t) => !t.ownerId)
  // rows glide when their order changes, not when one opens: they'd slide across its buttons
  const sorted = room.tasks.map((t) => `${t.id}${t.status}${t.ownerId}`).join()
  const tasks = (xs: Task[]) => xs.map((t) => (
    <TaskRow key={t.id} t={t} room={room} you={you} now={now} act={act} sorted={sorted} open={open === t.id} onToggle={() => onOpen?.(open === t.id ? null : t.id)} onTake={() => setTaking(t.id)} />
  ))
  const list = (xs: Task[]) => <Lane tasks={order(xs)} open={open} show={tasks} />
  if (act && !room.tasks.length) return (
    <>
      <p className="text-bone/70">Tasks show up here, sorted by person, once there’s a plan. You can also add your own.</p>
      <ul className="mt-4 divide-y divide-bone/12 border-y border-bone/12">
        {people.map((m) => <li key={m.id} className="flex flex-wrap items-baseline justify-between gap-x-6 py-2.5"><span className="min-w-0 break-words text-[17px]">{m.name}{m.id === you && <span className="text-bone/65"> (you)</span>}</span><Agent m={m} now={now} /></li>)}
      </ul>
    </>
  )
  return (
    <div className="divide-y divide-bone/12 border-y border-bone/12">
      {people.map((m) => {
        const mine = room.tasks.filter((t) => t.ownerId === m.id)
        return (
          <div key={m.id} className="grid grid-cols-1 gap-x-6 gap-y-2 py-4 md:grid-cols-[10.5rem_minmax(0,1fr)]">
            <Person m={m} you={you} now={now} waiting={waitingFor(room, m.id).length} link={!!act} />
            {mine.length ? list(mine) : <p className="py-2 text-bone/65">Nothing to do yet.</p>}
          </div>
        )
      })}
      {free.length > 0 && (
        <div className="grid grid-cols-1 gap-x-6 gap-y-2 py-4 md:grid-cols-[10.5rem_minmax(0,1fr)]">
          <p className="pt-2 text-[17px] text-bone/70">Free to take</p>
          {list(free)}
        </div>
      )}
      {act && moving && <TakeOver t={moving} room={room} you={you} act={act} onClose={() => setTaking(null)} />}
    </div>
  )
}

const RANK: Record<Status, number> = { stuck: 0, working: 1, todo: 2, done: 3 }
const order = (xs: Task[]) => [...xs].sort((a, b) => RANK[a.status] - RANK[b.status])

/** Finished work folds away once there's enough of it to push the rest of the board down. */
const DONE_SHOWN = 2
function Lane({ tasks, open, show }: { tasks: Task[]; open: string | null; show(xs: Task[]): React.ReactNode }) {
  const [all, setAll] = useState(false)
  const done = tasks.filter((t) => t.status === 'done')
  const folds = done.length > DONE_SHOWN
  const seen = folds && !all ? tasks.filter((t) => t.status !== 'done' || t.id === open) : tasks
  return (
    <div>
      <ul className="space-y-1.5">{show(seen)}</ul>
      {folds && <Button kind="quiet" className="mt-1" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Hide finished' : `Show ${done.length} finished`}</Button>}
    </div>
  )
}

function Person({ m, you, now, waiting, link }: { m: Member; you: string; now: number; waiting: number; link: boolean }) {
  const messages = `${waiting} ${waiting === 1 ? 'message' : 'messages'} to answer`
  return (
    <div className={cn('pt-1.5', link && 'max-md:flex max-md:flex-wrap max-md:items-baseline max-md:gap-x-3')}>
      <p className="truncate text-[17px]" title={m.name}>{m.name}{m.id === you && <span className="text-bone/65"> (you)</span>}</p>
      <Agent m={m} now={now} />
      {waiting > 0 && (link
        ? <button type="button" onClick={() => goTo('messages')} className="min-h-9 rounded text-sm text-[#e8b04a] underline decoration-[#e8b04a]/40 underline-offset-4 hover:decoration-[#e8b04a]">{messages}</button>
        : <p className="text-sm text-[#e8b04a]">{messages}</p>)}
    </div>
  )
}

function Agent({ m, now }: { m: Member; now: number }) {
  if (!m.agent) return null
  const live = m.agentSeenAt !== null && now - m.agentSeenAt < AGENT_LIVE
  return (
    <p className="flex items-baseline gap-1.5 text-sm text-bone/60">
      <span aria-hidden className={cn('size-1.5 shrink-0 -translate-y-px rounded-full', live ? 'bg-[#4fb6a6]' : 'border border-bone/50')} />
      <span className="text-balance">{m.agent}{m.agentSeenAt === null ? ', not connected' : live ? '' : `, seen ${span(now - m.agentSeenAt)} ago`}</span>
    </p>
  )
}

/** Ticks one of your own tasks off without opening it. Pressing it again puts the task back as it was. */
function Tick({ t, act }: { t: Task; act: Act }) {
  const before = useRef<{ status: Status; progress: number } | null>(null)
  const done = t.status === 'done'
  const press = () => {
    const back = before.current
    before.current = done ? null : { status: t.status, progress: t.progress }
    void act({ type: 'updateTask', taskId: t.id, ...(done ? back ?? { status: 'working' as const } : { status: 'done' as const }) })
  }
  return (
    <button type="button" role="checkbox" aria-checked={done} aria-label={`Done: ${t.title}`} title={done ? 'Not done after all' : 'Mark done'} onClick={press} className="group grid w-11 shrink-0 cursor-pointer justify-items-center pt-[.7rem] focus-visible:-outline-offset-2">
      <span className={cn('grid size-5 place-items-center rounded-full border transition-colors', done ? 'border-[#4fb6a6] bg-[#4fb6a6] text-soot' : 'border-bone/45 text-transparent group-hover:border-bone group-hover:text-bone/70')}><Check aria-hidden className="size-3" strokeWidth={3} /></span>
    </button>
  )
}

const MOVE = { layout: 'position' as const, transition: { layout: { duration: 0.45, ease: [0.2, 0.7, 0.2, 1] as const } } }

function TaskRow({ t, room, you, now, act, sorted, open, onToggle, onTake }: { t: Task; room: Room; you: string; now: number; act?: Act; sorted: string; open: boolean; onToggle(): void; onTake(): void }) {
  const waits = waitingOn(room, t)
  const stuck = t.status === 'stuck'
  const body = (
    <>
      <span className="flex items-baseline justify-between gap-4">
        <span className={cn('min-w-0 break-words text-[16px] leading-snug', t.status === 'done' && 'text-bone/65 line-through decoration-bone/30')}>{t.title}</span>
        <span className={cn('shrink-0 text-sm tnum', stuck ? 'font-medium text-[#e8b04a]' : t.status === 'working' ? 'text-[#7fd0c3]' : 'text-bone/65')}>
          {WORD[t.status]}{t.status === 'working' && ` ${t.progress}%`}{stuck && now - t.statusAt >= 60_000 && ` ${span(now - t.statusAt)}`}
          {act && <ChevronDown aria-hidden className={cn('ml-1.5 inline size-4 text-bone/50 transition-transform', open && 'rotate-180')} />}
        </span>
      </span>
      {t.note && t.status !== 'done' && <span className={cn('mt-1 block break-words text-[15px] leading-snug', stuck ? 'text-[#f1cf8f]' : 'text-bone/65')}>{t.note}</span>}
      {waits.length > 0 && t.status !== 'done' && <span className="mt-1 block text-sm text-bone/65">Waits for {waits.map((w) => w.title).join(', ')}</span>}
      {t.status === 'working' && (
        <span aria-hidden className="mt-2 block h-0.5 overflow-hidden rounded bg-bone/12"><span className="block h-full bg-[#4fb6a6] transition-[width] duration-500" style={{ width: `${t.progress}%` }} /></span>
      )}
    </>
  )
  const tone = stuck ? 'bg-[#e8b04a]/12' : t.status === 'working' ? 'bg-bone/[.07]' : 'bg-bone/[.03]'
  if (!act) return <motion.li {...MOVE} layoutDependency={sorted} className={cn('rounded-lg px-3.5 py-2.5 transition-colors duration-500', tone)}>{body}</motion.li>
  return (
    <motion.li {...MOVE} layoutDependency={sorted} id={`task-${t.id}`} className={cn('overflow-hidden rounded-lg transition-colors', tone, open && 'ring-1 ring-bone/30')}>
      <div className="flex">
        {t.ownerId === you && <Tick t={t} act={act} />}
        <button type="button" aria-expanded={open} onClick={onToggle} className={cn('block min-w-0 flex-1 py-2.5 pr-3 text-left transition-colors hover:bg-bone/[.06] focus-visible:-outline-offset-2', t.ownerId === you ? 'pl-0.5' : 'pl-3.5')}>{body}</button>
      </div>
      {open && <TaskEditor t={t} room={room} you={you} act={act} onTake={onTake} />}
      <Quiet t={t} room={room} you={you} now={now} onOpen={onTake} />
    </motion.li>
  )
}

function TaskEditor({ t, room, you, act, onTake }: { t: Task; room: Room; you: string; act: Act; onTake(): void }) {
  const [writing, setWriting] = useState<'no' | 'yes' | 'sent'>('no')
  const { copied, copy } = useCopy()
  const mine = t.ownerId === you
  const agent = room.members.find((m) => m.id === you)?.agent
  const [note, setNote] = useState(t.note)
  // only while it's being dragged, so an agent's update shows in an open task
  const [drag, setDrag] = useState<number | null>(null)
  const progress = drag ?? t.progress
  const drop = async () => { if (drag !== null) { await set({ progress: drag }); setDrag(null) } }
  const [asking, setAsking] = useState(false)
  const set = (p: { status?: Status; note?: string; progress?: number; ownerId?: string | null }) => act({ type: 'updateTask', taskId: t.id, ...p })
  const by = room.members.find((m) => m.id === t.updatedBy.memberId)
  return (
    <div className="space-y-4 bg-black/25 p-3.5">
      {t.detail && <p className="max-w-prose whitespace-pre-wrap text-[15px] leading-relaxed text-bone/80">{t.detail}</p>}

      {asking ? (
        <form onSubmit={async (e) => { e.preventDefault(); if (await set({ status: 'stuck', note })) setAsking(false) }} className="space-y-3">
          <Field label="What are you stuck on, and what have you tried?">{(id) => <Area id={id} rows={3} maxLength={LIMITS.text} value={note} onChange={(e) => setNote(e.target.value)} autoFocus />}</Field>
          <div className="flex flex-wrap gap-2"><Button type="submit" kind="main" disabled={!note.trim()}>Ask the team</Button><Button kind="quiet" onClick={() => setAsking(false)}>Cancel</Button></div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          {t.status === 'todo' && <Button kind="main" onClick={() => void set({ status: 'working', ...(!t.ownerId && { ownerId: you }) })}>{t.ownerId ? 'Start' : 'Take it and start'}</Button>}
          {t.status === 'stuck' && !mine && writing !== 'yes' && <Button kind="main" onClick={() => setWriting('yes')}>Offer help</Button>}
          {t.status === 'stuck' && <Button kind={mine ? 'main' : 'plain'} onClick={() => void set({ status: 'working', note: '' })}>Not stuck any more</Button>}
          {(t.status === 'working' || t.status === 'stuck') && <Button onClick={() => void set({ status: 'done' })}>Done</Button>}
          {t.status !== 'stuck' && t.status !== 'done' && <Button onClick={() => { setNote(''); setAsking(true) }}>I’m stuck</Button>}
          {t.status === 'done' && <Button onClick={() => void set({ status: 'working' })}>Reopen</Button>}
          {t.ownerId && !mine && (t.status === 'working' || t.status === 'stuck') && <Button onClick={onTake}>Take over</Button>}
          {writing !== 'yes' && (mine || t.status !== 'stuck') && <Button onClick={() => setWriting('yes')}>Ask about this</Button>}
          {mine && agent && t.status !== 'done' && (
            <Button onClick={() => void copy(t.status === 'todo' ? startTask(t, room) : carryOn(t, room))}><span aria-live="polite">{copied ? 'Copied. Paste it to your agent' : 'Copy message for my agent'}</span></Button>
          )}
        </div>
      )}
      {writing === 'yes' && <Compose room={room} you={you} task={t} act={act} onDone={(sent) => setWriting(sent ? 'sent' : 'no')} />}
      {writing === 'sent' && <p role="status" className="text-sm text-[#7fd0c3]">Sent. It’s in Team messages.</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Who">{(id) => (
          <Choice id={id} value={t.ownerId ?? ''} onChange={(e) => void set({ ownerId: e.target.value || null })}>
            <option value="">Nobody yet</option>
            {room.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </Choice>
        )}</Field>
        {t.status === 'working' && (
          <Field label={`How far along: ${progress}%`}>{(id) => (
            <input id={id} type="range" min={0} max={100} step={5} value={progress} className="h-11 w-full accent-[#4fb6a6]"
              onChange={(e) => setDrag(Number(e.target.value))} onPointerUp={() => void drop()} onKeyUp={() => void drop()} />
          )}</Field>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-bone/65">
        <span>{t.id}, last changed by {by?.name ?? 'someone who left'}{t.updatedBy.via === 'agent' && '’s agent'}{room.repo && t.branch && <>, on <a href={branchUrl(room, t.branch)} target="_blank" rel="noreferrer" className="break-all underline underline-offset-2 hover:text-bone">{t.branch}</a></>}</span>
        <Sure className="-mx-3" label="Delete task" question="Delete it for everyone?" run={() => void act({ type: 'deleteTask', taskId: t.id })} />
      </div>
    </div>
  )
}

export function AddTask({ room, you, act }: { room: Room; you: string; act: Act }) {
  const [title, setTitle] = useState('')
  const [owner, setOwner] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (title.trim() && await act({ type: 'addTask', title, ownerId: owner || null })) setTitle('')
  }
  // on a phone the rest of the form waits until there's a task to add
  const rest = title ? '' : 'max-sm:hidden'
  return (
    <form onSubmit={(e) => void submit(e)} className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_11rem_auto]">
      <Input aria-label="New task" placeholder="Add a task" maxLength={LIMITS.title} value={title} onChange={(e) => setTitle(e.target.value)} />
      <Choice aria-label="Who does it" className={rest} value={owner} onChange={(e) => setOwner(e.target.value)}>
        <option value="">Free to take</option>
        {room.members.map((m) => <option key={m.id} value={m.id}>{m.id === you ? 'Me' : m.name}</option>)}
      </Choice>
      <Button type="submit" className={rest} disabled={!title.trim()}>Add task</Button>
    </form>
  )
}
