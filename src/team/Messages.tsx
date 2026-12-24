import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { LIMITS, MESSAGE_KINDS, isRead, span, type Actor, type Message, type MessageKind, type Room, type Task } from '../../worker/src/model'
import { cn } from '@/lib/utils'
import type { Alerts } from './alerts'
import type { Act } from './api'
import { Area, Button, Choice, Section } from './ui'

const WORD: Record<MessageKind, string> = { problem: 'Problem', question: 'Question', suggestion: 'Suggestion' }
const INK: Record<MessageKind, string> = { problem: 'text-[#f0a184]', question: 'text-[#aab3f5]', suggestion: 'text-[#7fd0c3]' }

const nameOf = (room: Room, id: string | null) => (id ? room.members.find((m) => m.id === id)?.name ?? 'Someone who left' : 'everyone')
const author = (room: Room, by: Actor) => `${nameOf(room, by.memberId)}${by.via === 'agent' ? '’s agent' : ''}`
const when = (ms: number) => (ms < 60_000 ? 'just now' : `${span(ms)} ago`)

/** What people and their agents have raised with each other. Open ones first, newest on top. */
export function Messages({ room, you, now, act, alerts, answering, onAnswering }: { room: Room; you?: string; now: number; act?: Act; alerts?: Alerts; answering?: string | null; onAnswering?(messageId: string | null): void }) {
  const [writing, setWriting] = useState(false)
  const [old, setOld] = useState(false)
  const open = room.messages.filter((m) => !m.settled).reverse()
  const settled = room.messages.filter((m) => m.settled).reverse()
  const shown = act ? (old ? [...open, ...settled] : open) : [...open, ...settled].slice(0, 2)
  const isNew = (m: Message) => !!alerts && [m, ...m.replies].some((x) => x.n > alerts.since && x.by.memberId !== you)
  return (
    <Section title="Team messages" action={act && !writing && <Button className="min-h-9 px-4" onClick={() => setWriting(true)}>Send a message</Button>}>
      <p className="text-[15px] text-bone/60">{act ? 'For anything that affects the project. Your teammates’ agents read these too.' : 'People and their agents report problems, ask and answer here.'}</p>
      {alerts?.notifying === 'off' && <Button kind="quiet" className="-ml-3" onClick={() => void alerts.setNotifying(true)}>Notify me about new ones</Button>}
      {alerts?.notifying === 'on' && <Button kind="quiet" className="-ml-3" onClick={() => void alerts.setNotifying(false)}>Stop notifying me</Button>}
      {act && writing && <Compose room={room} you={you} act={act} onDone={() => setWriting(false)} />}
      <ul ref={alerts?.ref} className="mt-4 min-h-px space-y-2">
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((m) => (
            <motion.li key={m.id} id={act && `message-${m.id}`} layout="position" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}>
              <Thread m={m} isNew={isNew(m)} room={room} you={you} now={now} act={act} answering={answering === m.id} setAnswering={(on) => onAnswering?.(on ? m.id : null)} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {!shown.length && !writing && <p className="mt-3 text-[15px] text-bone/65">{settled.length ? 'Everything is settled.' : 'Nothing yet.'}</p>}
      {act && settled.length > 0 && <Button kind="quiet" className="-ml-3 mt-2" onClick={() => setOld(!old)}>{old ? 'Hide settled' : `Show ${settled.length} settled`}</Button>}
    </Section>
  )
}

function Thread({ m, isNew, room, you, now, act, answering, setAnswering }: { m: Message; isNew: boolean; room: Room; you?: string; now: number; act?: Act; answering: boolean; setAnswering(on: boolean): void }) {
  const [deciding, setDeciding] = useState<string | null>(null)
  const [text, setText] = useState('')
  const about = room.tasks.find((t) => t.id === m.taskId)
  const to = room.members.find((x) => x.id === m.to)
  const yours = !m.settled && !!you && m.to === you && !m.replies.some((r) => r.by.memberId === you)
  const answer = async (settled: boolean) => {
    if (text.trim() && await act?.({ type: 'reply', messageId: m.id, text, settled })) { setText(''); setAnswering(false) }
  }
  const decide = () => {
    const end = m.replies.at(-1)
    setDeciding(`${m.text}${end ? `\n${end.text}` : ''}`.slice(0, LIMITS.text))
  }
  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!deciding?.trim() || !await act?.({ type: 'remember', kind: 'decision', text: deciding, taskId: m.taskId })) return
    setDeciding(null)
    if (!m.settled) void act?.({ type: 'settle', messageId: m.id, settled: true })
  }
  return (
    <div className={cn('rounded-lg px-3.5 py-3 text-[15px] leading-snug transition-colors', m.settled ? 'bg-bone/[.03]' : 'bg-bone/[.07]', isNew && 'ring-1 ring-[#e8b04a]/60')}>
      <p className="text-sm text-bone/65">
        {isNew && <span className="mr-1.5 font-medium text-[#e8b04a]">New</span>}
        <span className={cn('font-medium', m.settled ? 'text-bone/65' : INK[m.kind])}>{m.settled ? `${WORD[m.kind]}, settled` : WORD[m.kind]}</span>
        {' '}from {author(room, m.by)} to {m.to && m.to === you ? 'you' : nameOf(room, m.to)}, {when(now - m.at)}
      </p>
      <p className={cn('mt-1 whitespace-pre-wrap break-words', m.settled && 'text-bone/65')}>{m.text}</p>
      {about && <p className="mt-1 text-sm text-bone/65">About “{about.title}”</p>}
      {m.replies.length > 0 && (
        <ul className="mt-2 space-y-2 border-l border-bone/20 pl-3">
          {m.replies.map((r) => (
            <motion.li key={r.n} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35 }}>
              <span className="whitespace-pre-wrap break-words">{r.text}</span>{' '}
              <span className="text-sm text-bone/65">{author(room, r.by)}, {when(now - r.at)}</span>
            </motion.li>
          ))}
        </ul>
      )}
      {act && (
        deciding !== null ? (
          <form className="mt-3 space-y-2" onSubmit={(e) => void save(e)}>
            <p className="text-sm text-bone/70">Say what was decided, in a way that makes sense on its own. Every agent reads it.</p>
            <Area aria-label="The decision" rows={3} maxLength={LIMITS.text} value={deciding} onChange={(e) => setDeciding(e.target.value)} autoFocus />
            <div className="flex flex-wrap gap-2"><Button type="submit" kind="main" disabled={!deciding.trim()}>Save decision</Button><Button kind="quiet" onClick={() => setDeciding(null)}>Cancel</Button></div>
          </form>
        ) : answering ? (
          <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); void answer(true) }}>
            <Area aria-label="Your answer" rows={2} maxLength={LIMITS.text} value={text} onChange={(e) => setText(e.target.value)} autoFocus />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" kind="main" disabled={!text.trim()}>Answer and settle</Button>
              <Button disabled={!text.trim()} onClick={() => void answer(false)}>Just answer</Button>
              <Button kind="quiet" onClick={() => setAnswering(false)}>Cancel</Button>
            </div>
          </form>
        ) : (
          <div className={cn('mt-1 flex flex-wrap items-center', yours ? 'mt-2.5' : '-mx-3')}>
            <Button kind={yours ? 'plain' : 'quiet'} className={cn(yours && 'mr-1 min-h-9 px-4')} onClick={() => setAnswering(true)}>{m.settled ? 'Reply' : 'Answer'}</Button>
            <Button kind="quiet" onClick={() => void act({ type: 'settle', messageId: m.id, settled: !m.settled })}>{m.settled ? 'Reopen' : 'Mark settled'}</Button>
            <Button kind="quiet" onClick={decide}>Save as decision</Button>
            {!m.settled && to?.agent && !m.replies.length && <span className={cn('basis-full text-sm text-bone/60', yours ? 'mt-2' : 'px-3')}>{isRead(room, m) ? `${to.name}’s agent has read this` : to.agentSeenAt ? `${to.name}’s agent reads this when it next checks in` : `${to.name}’s agent isn’t connected`}</span>}
          </div>
        )
      )}
    </div>
  )
}

/** A new message. With a task, it's about that task and starts out addressed to whoever has it. */
export function Compose({ room, you, task, act, onDone }: { room: Room; you?: string; task?: Task; act: Act; onDone(sent: boolean): void }) {
  const [p, setP] = useState<{ kind: MessageKind; to: string; text: string }>({ kind: task?.status === 'stuck' && task.ownerId !== you ? 'suggestion' : 'question', to: (task?.ownerId !== you && task?.ownerId) || '', text: '' })
  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (p.text.trim() && await act({ type: 'say', kind: p.kind, text: p.text, to: p.to || null, taskId: task?.id })) onDone(true)
  }
  return (
    <form onSubmit={(e) => void send(e)} className="mt-3 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Choice aria-label="What it is" value={p.kind} onChange={(e) => setP({ ...p, kind: e.target.value as MessageKind })}>{MESSAGE_KINDS.map((k) => <option key={k} value={k}>{WORD[k]}</option>)}</Choice>
        <Choice aria-label="Who it’s for" value={p.to} onChange={(e) => setP({ ...p, to: e.target.value })}>
          <option value="">For everyone</option>
          {room.members.filter((m) => m.id !== you).map((m) => <option key={m.id} value={m.id}>For {m.name}{m.agent && ' and their agent'}</option>)}
        </Choice>
      </div>
      <Area aria-label="Message" rows={3} maxLength={LIMITS.text} value={p.text} onChange={(e) => setP({ ...p, text: e.target.value })} autoFocus />
      <div className="flex gap-2"><Button type="submit" kind="main" disabled={!p.text.trim()}>Send</Button><Button kind="quiet" onClick={() => onDone(false)}>Cancel</Button></div>
    </form>
  )
}
