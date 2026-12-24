import { useState } from 'react'
import { LIMITS, type RoomView } from '../../worker/src/model'
import { deleteRoom, deviceLink, inviteLink, renewKey, type Act } from './api'
import { toLocalInput } from './time'
import { Button, CopyBlock, Dialog, Field, Input } from './ui'

/** People and everything that is set once: invites, the deadline, leaving and deleting. */
export function People({ view, myKey, act, blocked, onNewKey, onClose }: { view: RoomView; myKey: string; act: Act; blocked: boolean; onNewKey(key: string): void; onClose(): void }) {
  const { room, you } = view
  const lead = room.members.find((m) => m.id === you)?.lead
  const [sure, setSure] = useState<string | null>(null)
  const [endsAt, setEndsAt] = useState(() => toLocalInput(room.endsAt))
  const [failed, setFailed] = useState('')
  const ask = (id: string, label: string, question: string, run: () => void) => sure === id
    ? <span className="inline-flex flex-wrap items-center gap-1 text-[15px]"><span className="px-3">{question}</span> <Button kind="quiet" onClick={() => { setSure(null); run() }}>{label}</Button><Button kind="quiet" onClick={() => setSure(null)}>Cancel</Button></span>
    : <Button kind="quiet" onClick={() => setSure(id)}>{label}</Button>
  const remove = async () => {
    try { await deleteRoom(myKey); onClose() } catch (e) { setFailed(e instanceof Error ? e.message : 'The room wasn’t deleted. Please try again.') }
  }
  const [keyFailed, setKeyFailed] = useState('')
  const replaceKey = async () => {
    setKeyFailed('')
    try { onNewKey(await renewKey({ key: myKey, name: room.name })) } catch (e) { setKeyFailed(e instanceof Error ? e.message : 'The link wasn’t replaced. Please try again.') }
  }
  return (
    <Dialog title="People and settings" onClose={onClose}>
      <div className="space-y-8">
        <div>
          <p className="mb-2">Send this to your teammates ({room.members.length} of {LIMITS.members} here):</p>
          <CopyBlock text={inviteLink(view.invite)} label="Invite link" />
          {lead && <div className="-ml-3 mt-1">{ask('reset', 'Make a new link', 'The old link stops working.', () => void act({ type: 'resetInvite' }))}</div>}
        </div>

        <ul className="divide-y divide-bone/12 border-y border-bone/12">
          {room.members.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="min-w-0">{m.name}{m.id === you && ' (you)'}{m.skills && <span className="block text-sm text-bone/60">{m.skills}</span>}</span>
              {lead && !m.lead && <div className="-mr-3">{ask(m.id, 'Remove', `Remove ${m.name} and their agent? The invite link will change too.`, () => void act({ type: 'removeMember', memberId: m.id }))}</div>}
              {!lead && m.id === you && <div className="-mr-3">{ask(m.id, 'Leave', 'Leave this room?', () => void act({ type: 'removeMember', memberId: you }))}</div>}
            </li>
          ))}
        </ul>

        {lead && (
          <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); void act({ type: 'editRoom', endsAt: new Date(endsAt).getTime() }) }}>
            <div className="min-w-56 flex-1"><Field label="Deadline">{(id) => <Input id={id} type="datetime-local" required value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />}</Field></div>
            <Button type="submit" className="min-h-11" disabled={endsAt === toLocalInput(room.endsAt)}>Save deadline</Button>
          </form>
        )}

        <div>
          <p className="mb-2">Open the room on your own phone or another computer:</p>
          <CopyBlock text={deviceLink(myKey)} label="Your personal link" />
          <p className="mt-2 text-sm text-bone/60">Anyone with this link can act as you, so keep it to yourself. If it got out, replace it: the old link stops working, and you’ll need to connect your agent and other devices again.</p>
          <div className="-ml-3 mt-1">{ask('key', 'Replace my link', 'Your old link and your agent will stop working.', () => void replaceKey())}</div>
          {keyFailed && <p role="alert" className="mt-2 text-[#f1cf8f]">{keyFailed}</p>}
        </div>

        {blocked && <p className="text-[15px] text-bone/70">Your browser is blocking notifications from Hextrove. To hear about new messages while you’re in another tab, allow them in its settings for this site.</p>}

        <div className="text-[15px] text-bone/70">
          <p>The room and everything in it is deleted 30 days after the deadline.</p>
          {lead && <div className="-ml-3 mt-1">{ask('delete', 'Delete the room now', 'Delete it for everyone? This can’t be undone.', () => void remove())}</div>}
          {failed && <p role="alert" className="mt-2 text-[#f1cf8f]">{failed}</p>}
        </div>
      </div>
    </Dialog>
  )
}
