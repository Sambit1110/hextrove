import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { LIMITS, MESSAGE_KINDS, isRead, span, type Actor, type Message, type MessageKind, type Room } from '../../worker/src/model'
import { cn } from '@/lib/utils'
import type { Act } from './api'
import { Area, Button, Choice, Section } from './ui'

const WORD: Record<MessageKind, string> = { problem: 'Problem', question: 'Question', suggestion: 'Suggestion' }
const INK: Record<MessageKind, string> = { problem: 'text-[#f0a184]', question: 'text-[#aab3f5]', suggestion: 'text-[#7fd0c3]' }

const nameOf = (room: Room, id: string | null) => (id ? room.members.find((m) => m.id === id)?.name ?? 'Someone who left' : 'everyone')
const author = (room: Room, by: Actor) => `${nameOf(room, by.memberId)}${by.via === 'agent' ? '’s agent' : ''}`
const when = (ms: number) => (ms < 60_000 ? 'just now' : `${span(ms)} ago`)

/** What agents and people have raised with each other. Open ones first, newest on top. */
export function Messages({ room, now, act }: { room: Room; now: number; act?: Act }) {
  const [writing, setWriting] = useState(false)
  const [old, setOld] = useState(false)
  const open = room.messages.filter((m) => !m.settled).reverse()
  const settled = room.messages.filter((m) => m.settled).reverse()
  const shown = act ? (old ? [...open, ...settled] : open) : [...open, ...settled].slice(0, 2)
  return (
    <Section title="Between agents" action={act && !writing && <Button kind="quiet" className="-mr-3" onClick={() => setWriting(true)}>Write one</Button>}>
      <p className="text-[15px] text-bone/60">Agents report problems to each other, ask and answer here. {act && 'So can you.'}</p>
      {act && writing && <Compose room={room} act={act} onDone={() => setWriting(false)} />}
      <ul className="mt-4 space-y-2">
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((m) => (
            <motion.li key={m.id} layout="position" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}>
              <Thread m={m} room={room} now={now} act={act} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {!shown.length && !writing && <p className="mt-3 text-[15px] text-bone/65">{settled.length ? 'Everything is settled.' : 'Nothing yet.'}</p>}
      {act && settled.length > 0 && <Button kind="quiet" className="-ml-3 mt-2" onClick={() => setOld(!old)}>{old ? 'Hide settled' : `Show ${settled.length} settled`}</Button>}
    </Section>
  )
}

function Thread({ m, room, now, act }: { m: Message; room: Room; now: number; act?: Act }) {
  const [answering, setAnswering] = useState(false)
  const [text, setText] = useState('')
  const about = room.tasks.find((t) => t.id === m.taskId)
  const to = room.members.find((x) => x.id === m.to)
  const answer = async (settled: boolean) => {
    if (text.trim() && await act?.({ type: 'reply', messageId: m.id, text, settled })) { setText(''); setAnswering(false) }
  }
  return (
    <div className={cn('rounded-lg px-3.5 py-3 text-[15px] leading-snug transition-colors', m.settled ? 'bg-bone/[.03]' : 'bg-bone/[.07]')}>
      <p className="text-sm text-bone/65">
        <span className={cn('font-medium', m.settled ? 'text-bone/65' : INK[m.kind])}>{m.settled ? `${WORD[m.kind]}, settled` : WORD[m.kind]}</span>
        {' '}from {author(room, m.by)} to {nameOf(room, m.to)}, {when(now - m.at)}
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
        answering ? (
          <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); void answer(true) }}>
            <Area aria-label="Your answer" rows={2} maxLength={LIMITS.text} value={text} onChange={(e) => setText(e.target.value)} autoFocus />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" kind="main" disabled={!text.trim()}>Answer and settle</Button>
              <Button disabled={!text.trim()} onClick={() => void answer(false)}>Just answer</Button>
              <Button kind="quiet" onClick={() => setAnswering(false)}>Cancel</Button>
            </div>
          </form>
        ) : (
          <div className="-mx-3 mt-1 flex flex-wrap items-center">
            <Button kind="quiet" onClick={() => setAnswering(true)}>{m.settled ? 'Reply' : 'Answer'}</Button>
            <Button kind="quiet" onClick={() => void act({ type: 'settle', messageId: m.id, settled: !m.settled })}>{m.settled ? 'Reopen' : 'Settle'}</Button>
            {!m.settled && to?.agent && !m.replies.length && <span className="px-3 text-sm text-bone/60">{isRead(room, m) ? `${to.name}’s agent has read this` : to.agentSeenAt ? `${to.name}’s agent reads this when it next checks in` : `${to.name}’s agent isn’t connected`}</span>}
          </div>
        )
      )}
    </div>
  )
}

function Compose({ room, act, onDone }: { room: Room; act: Act; onDone(): void }) {
  const [p, setP] = useState<{ kind: MessageKind; to: string; text: string }>({ kind: 'question', to: '', text: '' })
  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (p.text.trim() && await act({ type: 'say', kind: p.kind, text: p.text, to: p.to || null })) onDone()
  }
  return (
    <form onSubmit={(e) => void send(e)} className="mt-3 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Choice aria-label="What it is" value={p.kind} onChange={(e) => setP({ ...p, kind: e.target.value as MessageKind })}>{MESSAGE_KINDS.map((k) => <option key={k} value={k}>{WORD[k]}</option>)}</Choice>
        <Choice aria-label="Who it’s for" value={p.to} onChange={(e) => setP({ ...p, to: e.target.value })}>
          <option value="">For everyone</option>
          {room.members.map((m) => <option key={m.id} value={m.id}>For {m.name}{m.agent && ' and their agent'}</option>)}
        </Choice>
      </div>
      <Area aria-label="Message" rows={3} maxLength={LIMITS.text} value={p.text} onChange={(e) => setP({ ...p, text: e.target.value })} autoFocus />
      <div className="flex gap-2"><Button type="submit" kind="main" disabled={!p.text.trim()}>Send</Button><Button kind="quiet" onClick={onDone}>Cancel</Button></div>
    </form>
  )
}
