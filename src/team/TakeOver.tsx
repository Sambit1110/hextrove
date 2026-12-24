import { useState } from 'react'
import { quietFor, span, type Room, type Task } from '../../worker/src/model'
import type { Act } from './api'
import { branchUrl } from './TeamCode'
import { carryOn } from './prompts'
import { Button, CopyBlock, Dialog } from './ui'

/** Under a task whose agent has stopped checking in. The room can't see tokens, so it says what it knows. */
export function Quiet({ t, room, you, now, onOpen }: { t: Task; room: Room; you: string; now: number; onOpen(): void }) {
  const quiet = quietFor(room, t, now)
  if (!quiet || now >= room.endsAt) return null
  const own = t.ownerId === you
  const name = room.members.find((m) => m.id === t.ownerId)?.name
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3.5 pb-1 pt-1.5 text-sm text-[#f1cf8f]">
      <span>{own ? 'Your' : `${name}’s`} agent has been quiet for {span(quiet)}. It may be out of tokens.</span>
      <Button kind="quiet" className="-mx-3 text-[#f6dca8]" onClick={onOpen}>{own ? 'What to do' : 'Take over'}</Button>
    </div>
  )
}

/** Hands a half-finished task to you, then gives you the message that gets your agent going on it. */
export function TakeOver({ t, room, you, act, onClose }: { t: Task; room: Room; you: string; act: Act; onClose(): void }) {
  const [from] = useState(() => (t.ownerId === you ? undefined : room.members.find((m) => m.id === t.ownerId)?.name))
  const [busy, setBusy] = useState(false)
  const take = async () => { setBusy(true); await act({ type: 'takeOver', taskId: t.id }); setBusy(false) }
  if (t.ownerId !== you) return (
    <Dialog title={`Take over “${t.title}”?`} onClose={onClose}>
      <div className="space-y-4 text-[16px] leading-relaxed">
        <p>It moves to you at {t.progress}%, with its notes. {from && `${from} gets a message to push their code and stop working on it.`}</p>
        {t.note && <p className="border-l border-bone/30 pl-4 text-bone/75">{t.note}</p>}
        <div className="flex flex-wrap gap-2 pt-1"><Button kind="main" disabled={busy} onClick={() => void take()}>Take it over</Button><Button kind="quiet" onClick={onClose}>Cancel</Button></div>
      </div>
    </Dialog>
  )
  return (
    <Dialog title={from ? `“${t.title}” is yours now` : `Carry on with “${t.title}”`} onClose={onClose}>
      <div className="space-y-4 text-[16px] leading-relaxed">
        <p>{from && room.repo && t.branch
          ? <>First check that {from}’s latest code is on <a href={branchUrl(room, t.branch)} target="_blank" rel="noreferrer" className="underline decoration-bone/30 underline-offset-4 hover:decoration-bone">{t.branch}</a>. If GitHub can’t find it, ask {from} to push. The room passes on the notes, not the code.</>
          : from
          ? `First make sure ${from}’s code is pushed to where your team shares it. The room passes on the notes, not the code.`
          : 'If your agent is out of tokens, push your code first. Then connect another agent the same way as before, or ask a teammate to press Take over on this task.'}</p>
        <div>
          <p className="mb-2">{from ? 'Then give your agent this:' : 'Give the next agent this:'}</p>
          <CopyBlock text={carryOn(t, room, from)} label="Message for your coding agent" />
        </div>
      </div>
    </Dialog>
  )
}
