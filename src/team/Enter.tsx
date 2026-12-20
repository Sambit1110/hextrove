import { useState, type FormEvent } from 'react'
import { LIMITS } from '../../worker/src/model'
import { AGENTS } from './agents'
import { joinRoom, startRoom, type Me, type SavedRoom } from './api'
import { defaultDeadline, toLocalInput } from './time'
import { Button, Choice, Field, Input } from './ui'

const NO_AGENT = 'I don’t use one'

/** Starting a room and joining one ask for the same things about you. */
export function Enter({ invite, rooms, onIn }: { invite: string | null; rooms: SavedRoom[]; onIn(key: string): void }) {
  const [room, setRoom] = useState(() => ({ name: '', event: '', endsAt: toLocalInput(defaultDeadline()) }))
  const [me, setMe] = useState<Me>({ name: '', skills: '', agent: 'Claude Code' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    const who = { ...me, agent: me.agent === NO_AGENT ? '' : me.agent }
    try {
      const { key } = invite
        ? await joinRoom(invite, who)
        : await startRoom({ name: room.name, event: room.event, brief: '', endsAt: new Date(room.endsAt).getTime() }, who)
      onIn(key)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-x-16 gap-y-10 px-5 py-12 md:grid-cols-[1fr_1.1fr] md:py-20">
      <div>
        <h1 className="font-display text-[clamp(2.4rem,5vw,3.8rem)] leading-[1.02]">{invite ? 'Join your team' : 'Start a team room'}</h1>
        <p className="mt-5 max-w-sm text-[17px] leading-relaxed text-bone/75">
          {invite
            ? 'You’ll see the plan, who is doing what, and everything the team has worked out so far.'
            : 'One person starts the room and sends everyone a link. There are no accounts: this browser remembers you.'}
        </p>
        {rooms.length > 0 && (
          <div className="mt-10">
            <h2 className="text-bone/60">Your rooms on this device</h2>
            <ul className="mt-2">{rooms.map((r) => (
              <li key={r.key}><button type="button" onClick={() => onIn(r.key)} className="py-1.5 text-left text-[17px] underline decoration-bone/30 underline-offset-4 hover:decoration-bone">{r.name}</button></li>
            ))}</ul>
          </div>
        )}
      </div>

      <form onSubmit={(e) => void submit(e)} className="space-y-5">
        {!invite && (
          <>
            <Field label="Team name">{(id) => <Input id={id} required maxLength={LIMITS.name} value={room.name} onChange={(e) => setRoom({ ...room, name: e.target.value })} autoComplete="off" />}</Field>
            <div className="grid gap-5 sm:grid-cols-2">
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
        <Button type="submit" kind="main" className="min-h-12 px-7" disabled={busy}>{busy ? 'One moment' : invite ? 'Join room' : 'Start room'}</Button>
      </form>
    </div>
  )
}
