import { useRef, useState, type FormEvent } from 'react'
import { LIMITS } from '../../worker/src/model'
import { OPENING, sampleRoom } from '@/home/sample'
import { cn } from '@/lib/utils'
import { Scene } from '@/scene/Scene'
import { AGENTS } from './agents'
import { joinRoom, roomIdOf, startRoom, type Me, type SavedRoom } from './api'
import { findInvite } from './invite'
import { defaultDeadline, toLocalInput } from './time'
import { Button, Choice, Field, Input } from './ui'

const board = () => ({ room: sampleRoom(OPENING), now: OPENING })
const NO_AGENT = 'I don’t use one'

interface Props {
  /** From an opened invite link. Without one, people choose between starting a room and pasting a link. */
  invite: string | null
  joining: boolean
  onJoining(joining: boolean): void
  rooms: SavedRoom[]
  onIn(key: string): void
}

/** Starting a room and joining one ask for the same things about you. */
export function Enter({ invite, joining, onJoining, rooms, onIn }: Props) {
  const join = !!invite || joining
  const [link, setLink] = useState('')
  const [openedAt] = useState(() => Date.now())
  const [localHour] = useState(() => { const d = new Date(); return d.getHours() + d.getMinutes() / 60 })
  const hour = useRef(localHour)
  const [room, setRoom] = useState(() => ({ name: '', event: '', endsAt: toLocalInput(defaultDeadline()) }))
  const [me, setMe] = useState<Me>({ name: '', skills: '', agent: 'Claude Code' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const found = invite ? { invite } : findInvite(link)
    if (join && 'problem' in found) { setError(found.problem); return }
    const to = join && 'invite' in found ? found.invite : null
    // already in this room on this device: open it instead of joining twice
    const mine = to && rooms.find((r) => roomIdOf(r.key) === roomIdOf(to))
    if (mine) { onIn(mine.key); return }
    setBusy(true)
    const who = { ...me, agent: me.agent === NO_AGENT ? '' : me.agent }
    try {
      const { key } = to
        ? await joinRoom(to, who)
        : await startRoom({ name: room.name, event: room.event, brief: '', endsAt: new Date(room.endsAt).getTime() }, who)
      onIn(key)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  return (
    <div className="relative isolate">
    {/* the same table as the home page, lit for the time it is where you are */}
    <div aria-hidden className="absolute inset-x-0 -top-16 -z-10 h-[34rem] lg:fixed lg:inset-0 lg:h-auto">
      <Scene hour={hour} room={board} poster="dusk" />
      <div className="absolute inset-0 bg-[linear-gradient(0deg,#151413_0%,rgba(21,20,19,.55)_45%,rgba(21,20,19,.45)_100%)] lg:bg-[linear-gradient(90deg,rgba(14,14,15,.82)_0%,rgba(14,14,15,.45)_45%,rgba(14,14,15,.3)_100%)]" />
    </div>
    <div className="mx-auto grid max-w-[88rem] gap-x-16 gap-y-10 px-5 pb-12 pt-16 md:px-8 md:pt-28 lg:min-h-[calc(100dvh-9rem)] lg:grid-cols-[1fr_31rem] lg:items-center lg:py-10">
      <div>
        <h1 className="font-display text-[clamp(2.9rem,6.4vw,6rem)] leading-[.96] tracking-[-.015em]">{join ? 'Join your team' : 'Start a team room'}</h1>
        <p className="mt-6 max-w-sm text-[18px] leading-relaxed text-bone/85">
          {join
            ? 'You’ll see the plan, who is doing what, and everything the team has worked out so far.'
            : 'One person starts the room and sends everyone a link. There are no accounts: this browser remembers you.'}
        </p>
        {rooms.length > 0 && (
          <div className="mt-10">
            <h2 className="text-bone/70">Your rooms on this device</h2>
            <ul className="mt-2">{rooms.map((r) => (
              <li key={r.key}><button type="button" onClick={() => onIn(r.key)} className="py-1.5 text-left text-[17px] underline decoration-bone/30 underline-offset-4 hover:decoration-bone">{r.name}{r.event && `, ${r.event}`}</button>{r.endsAt && r.endsAt < openedAt && <span className="text-bone/65"> (finished)</span>}</li>
            ))}</ul>
          </div>
        )}
      </div>

      <form onSubmit={(e) => void submit(e)} className="space-y-5 rounded-3xl bg-[#1b1a18] p-5 shadow-[0_40px_90px_-30px_rgba(0,0,0,.7)] ring-1 ring-bone/12 sm:p-8">
        {!invite && (
          <div role="group" aria-label="Start or join" className="grid grid-cols-2 gap-1 rounded-full bg-black/30 p-1">
            {[false, true].map((j) => (
              <button key={String(j)} type="button" aria-pressed={joining === j} onClick={() => { setError(''); onJoining(j) }}
                className={cn('min-h-11 rounded-full text-[16px] transition-colors', joining === j ? 'bg-bone text-soot' : 'text-bone/75 hover:text-bone')}>{j ? 'Join a room' : 'Start a room'}</button>
            ))}
          </div>
        )}
        {joining && !invite && (
          <Field label="Invite link" hint="Ask a teammate to press “Copy invite link” in the room and send it to you.">{(id, h) => <Input id={id} aria-describedby={h} required value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste it here" autoComplete="off" autoCapitalize="off" spellCheck={false} />}</Field>
        )}
        {!join && (
          <>
            <Field label="Team name">{(id) => <Input id={id} required maxLength={LIMITS.name} value={room.name} onChange={(e) => setRoom({ ...room, name: e.target.value })} autoComplete="off" />}</Field>
            <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
              <Field label="Hackathon (optional)">{(id) => <Input id={id} maxLength={LIMITS.title} value={room.event} onChange={(e) => setRoom({ ...room, event: e.target.value })} autoComplete="off" />}</Field>
              <Field label="When do you submit?">{(id) => <Input id={id} type="datetime-local" required value={room.endsAt} onChange={(e) => setRoom({ ...room, endsAt: e.target.value })} />}</Field>
            </div>
          </>
        )}
        <Field label="Your name">{(id) => <Input id={id} required maxLength={LIMITS.name} value={me.name} onChange={(e) => setMe({ ...me, name: e.target.value })} autoComplete="given-name" />}</Field>
        <Field label="What are you good at?" hint="The plan uses this to split the work.">{(id, h) => <Input id={id} aria-describedby={h} placeholder="React, design, talking to judges" maxLength={LIMITS.title} value={me.skills} onChange={(e) => setMe({ ...me, skills: e.target.value })} />}</Field>
        <Field label="Your coding agent">{(id) => (
          <Choice id={id} value={me.agent} onChange={(e) => setMe({ ...me, agent: e.target.value })}>
            {AGENTS.map((a) => <option key={a}>{a}</option>)}
            <option>{NO_AGENT}</option>
          </Choice>
        )}</Field>
        {error && <p role="alert" className="rounded-lg bg-[#e8b04a]/15 px-4 py-3 text-[#f6dca8]">{error}</p>}
        <Button type="submit" kind="main" className="min-h-12 w-full px-7 text-[17px]" disabled={busy}>{busy ? 'One moment' : join ? 'Join room' : 'Start room'}</Button>
      </form>
    </div>
    </div>
  )
}
