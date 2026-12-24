import type { ReactNode } from 'react'
import { kitStory } from '../../worker/src/kit'
import { setupTask, waitingFor, waitingOn, type Room } from '../../worker/src/model'
import { useCopy, type Act } from './api'
import { goTo } from './go'
import { startTask } from './prompts'
import { CopyWriteUp, timeToSubmit } from './Submission'
import { Button } from './ui'

const SHOWN = 2
interface Item { key: string; title: ReactNode; text?: string; action?: (kind: 'main' | 'plain') => ReactNode }

/** Everything in the room that's waiting for this person, most urgent first, so nobody has to go looking for it. */
export function ForYou({ room, you, now, act, onAnswer, onTask, onCode }: { room: Room; you: string; now: number; act: Act; onAnswer(messageId: string): void; onTask(taskId: string): void; onCode(): void }) {
  const { copied, copy } = useCopy()
  const me = room.members.find((m) => m.id === you)
  const nameOf = (id: string | null) => room.members.find((m) => m.id === id)?.name ?? 'Someone who left'
  const items: Item[] = []

  const asked = waitingFor(room, you)
  for (const m of asked.slice(0, SHOWN)) items.push({
    key: m.id,
    title: `${nameOf(m.by.memberId)}${m.by.via === 'agent' ? '’s agent' : ''} ${m.kind === 'question' ? 'asked you' : m.kind === 'problem' ? 'told you about a problem' : 'has a suggestion for you'}`,
    text: m.text,
    action: (kind) => <Button kind={kind} onClick={() => onAnswer(m.id)}>Answer</Button>,
  })
  if (asked.length > SHOWN) items.push({ key: 'more', title: `${asked.length - SHOWN} more to answer`, action: () => <Button onClick={() => goTo('messages')}>See all messages</Button> })

  // once time's up there's nothing left to start, only messages to answer
  const over = now >= room.endsAt
  const mine = over ? [] : room.tasks.filter((t) => t.ownerId === you)
  const busy = mine.some((t) => t.status === 'working' || t.status === 'stuck')
  const next = mine.find((t) => t.status === 'todo' && !waitingOn(room, t).length)
  const first = setupTask(room)
  const agent = !!me?.agentSeenAt
  if (!busy && next) items.push({
    key: next.id,
    title: `Your next task: ${next.title}`,
    text: `${next.id === first?.id ? 'The others are waiting for this one. ' : ''}${agent ? 'Paste this message to your agent and it starts.' : next.detail}`,
    action: (kind) => agent
      ? <Button kind={kind} onClick={() => void copy(startTask(next, room))}><span aria-live="polite">{copied ? 'Copied' : 'Copy message for my agent'}</span></Button>
      : <Button kind={kind} onClick={() => void act({ type: 'updateTask', taskId: next.id, status: 'working' })}>Start</Button>,
  })
  else if (!busy && first && first.status !== 'done' && mine.some((t) => t.status === 'todo')) items.push({
    key: 'setup',
    title: `${first.ownerId ? `${nameOf(first.ownerId)} is` : 'Someone needs to be'} setting up the shared project`,
    text: 'Your first task opens as soon as it’s in. It should take under 30 minutes.',
  })

  for (const t of room.tasks.filter((t) => !over && t.status === 'stuck' && t.ownerId !== you).slice(0, SHOWN)) items.push({
    key: t.id,
    title: `${t.ownerId ? nameOf(t.ownerId) : 'Someone'} is stuck on “${t.title}”`,
    text: t.note,
    action: (kind) => <Button kind={kind} onClick={() => onTask(t.id)}>See if you can help</Button>,
  })

  if (room.goal && timeToSubmit(room, now)) items.push(room.kit && kitStory(room.kit)
    ? { key: 'kit', title: 'Your submission is drafted', text: 'Read it through, check what’s listed, then copy it into your hackathon’s form.', action: (kind) => <Button kind={kind} onClick={() => goTo('submission')}>Go to the submission</Button> }
    : { key: 'kit', title: 'Someone needs to write the submission', text: agent ? 'One person does this. Your agent drafts it from what works, then everyone reads it.' : 'One person does this, before the last hour.', action: (kind) => (agent ? <CopyWriteUp room={room} kind={kind} /> : <Button kind={kind} onClick={() => goTo('submission')}>Go to the submission</Button>) })
  else if (!over && !room.repo && room.goal && room.tasks.length > 0 && room.members.filter((m) => m.agent).length > 1) items.push({
    key: 'code',
    title: 'Your team needs one place for its code',
    text: 'Add a GitHub repository before anyone builds, so every agent works on the same project.',
    action: (kind) => <Button kind={kind} onClick={onCode}>Add GitHub link</Button>,
  })

  if (!items.length) return null
  // one filled button at a time: the first thing to do
  const lead = items.findIndex((x) => x.action && x.key !== 'more')
  return (
    <section aria-label="For you now" className="mt-8 rounded-2xl bg-bone/[.07] px-5 pb-1.5 pt-4">
      <h2 className="font-display text-[1.45rem] leading-none">For you now</h2>
      <ul className="mt-2 divide-y divide-bone/12">
        {items.map((x, i) => (
          <li key={x.key} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-3.5">
            <div className="min-w-0 flex-1 basis-64">
              <p className="break-words text-[17px] leading-snug">{x.title}</p>
              {x.text && <p className="mt-1 line-clamp-2 max-w-[75ch] break-words text-[15px] leading-snug text-bone/70">{x.text}</p>}
            </div>
            {x.action?.(i === lead ? 'main' : 'plain')}
          </li>
        ))}
      </ul>
    </section>
  )
}
