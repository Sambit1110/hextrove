import { useEffect, useState } from 'react'
import { AddTask, Board } from './Board'
import { Connect } from './Connect'
import { MemoryPanel } from './Memory'
import { Messages } from './Messages'
import { NightLine, skyAt } from './NightLine'
import { People } from './People'
import { Agreement, PlanMaker, PlanReview, PlanSummary } from './Plan'
import { TOO_MANY, dropRoom, inviteLink, saveRoom, useCopy, useNow, useRoom } from './api'
import { Problem } from './problem'
import { Button, Section } from './ui'

export function RoomPage({ myKey, onLeave, onNewKey }: { myKey: string; onLeave(): void; onNewKey(key: string): void }) {
  const live = useRoom(myKey)
  const { view, gone, act } = live
  const now = useNow()
  const { copied, copy } = useCopy()
  const [dialog, setDialog] = useState<'plan' | 'connect' | 'people' | null>(null)
  const { clearError } = live
  const close = () => { clearError(); setDialog(null) }
  const name = view?.room.name

  useEffect(() => {
    if (!name) return
    saveRoom({ key: myKey, name })
    document.title = `${name} | Hextrove`
    return () => { document.title = 'Team room | Hextrove' }
  }, [myKey, name])
  // too many tabs is the one case where the key still works
  useEffect(() => { if (gone && gone !== TOO_MANY) dropRoom(myKey) }, [gone, myKey])

  if (gone) return (
    <div className="mx-auto max-w-xl px-5 py-24">
      <h1 className="font-display text-4xl">{gone === TOO_MANY ? 'Open in too many places' : 'This room is closed'}</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-bone/75">{gone}</p>
      {gone === TOO_MANY
        ? <Button kind="main" className="mt-8" onClick={() => location.reload()}>Open it here</Button>
        : <Button kind="main" className="mt-8" onClick={onLeave}>Start a new room</Button>}
    </div>
  )
  if (!view) return <p role="status" className="px-5 py-24 text-center text-bone/70">{live.online ? 'Opening your room' : 'Can’t reach the room yet. Still trying.'}</p>

  const { room, you, warnings } = view
  const me = room.members.find((m) => m.id === you)
  const alone = room.members.length === 1
  const unconnected = me?.agent && !me.agentSeenAt

  return (
    <div className="mx-auto max-w-[88rem] px-5 pb-24 pt-4 md:px-8">
      {/* the sky outside right now, behind the countdown */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-16 -z-10 h-[30rem] transition-colors duration-[2s] [mask-image:linear-gradient(#000,transparent)]" style={{ backgroundColor: `color-mix(in oklab, ${skyAt(now)} 34%, #151413)`, opacity: 0.75 }} />
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="min-w-0 break-words font-display text-[1.7rem] leading-tight">{room.name}{room.event && <span className="text-bone/60">, {room.event}</span>}</h1>
        <div className="-mx-3 flex flex-wrap">
          <Button kind="quiet" onClick={() => void copy(inviteLink(view.invite), 'invite')}><span aria-live="polite">{copied === 'invite' ? 'Link copied' : 'Copy invite link'}</span></Button>
          <Button kind="quiet" onClick={() => setDialog('connect')}>Connect agent</Button>
          <Button kind="quiet" onClick={() => setDialog('people')}>People and settings</Button>
        </div>
      </div>

      {!live.online && <p role="status" className="mt-4 rounded-lg bg-[#e8b04a]/15 px-4 py-3 text-[#f6dca8]">Can’t reach the room right now, so this may be out of date. Reconnecting.</p>}
      {live.error && !dialog && (
        <div role="alert" className="fixed inset-x-4 bottom-4 z-[80] mx-auto flex max-w-xl items-center justify-between gap-4 rounded-xl bg-[#f3dfb2] px-4 py-3 text-soot shadow-2xl">
          <span>{live.error}</span><button type="button" onClick={clearError} className="shrink-0 rounded px-2 py-1 hover:bg-black/10">Close</button>
        </div>
      )}

      <div className="mt-6"><NightLine room={room} now={now} /></div>

      {(alone || unconnected || (!room.goal && !room.proposal)) && (
        <ul className="mt-10 grid gap-px overflow-hidden rounded-2xl bg-bone/12 text-[15px] md:grid-cols-3">
          <Todo done={!alone} title="Bring your team in" text="Send the link. Nobody needs an account."><Button onClick={() => void copy(inviteLink(view.invite), 'todo')}>{copied === 'todo' ? 'Link copied' : 'Copy invite link'}</Button></Todo>
          <Todo done={!unconnected} title="Connect your coding agent" text="It reads the plan and keeps the board current for you."><Button onClick={() => setDialog('connect')}>Connect agent</Button></Todo>
          <Todo done={!!room.goal || !!room.proposal} title="Make a plan" text="Agree on the goal and split the work before anyone builds."><Button onClick={() => setDialog('plan')}>Make a plan</Button></Todo>
        </ul>
      )}

      {room.proposal && <div className="mt-8"><PlanReview key={room.proposal.at} proposal={room.proposal} room={room} warnings={warnings} act={act} /></div>}

      <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <div className="space-y-12">
          <Section title="Who’s doing what">
            <Board room={room} you={you} now={now} act={act} />
            <AddTask room={room} you={you} act={act} />
          </Section>
          <Agreement room={room} act={act} />
        </div>
        <div className="space-y-12">
          <PlanSummary room={room} onPlan={() => setDialog('plan')} />
          <Messages room={room} now={now} act={act} />
          <MemoryPanel room={room} now={now} act={act} />
        </div>
      </div>

      <Problem.Provider value={live.error}>
        {dialog === 'plan' && <PlanMaker view={view} act={act} draftPlan={live.draftPlan} onClose={close} />}
        {dialog === 'connect' && <Connect view={view} myKey={myKey} now={now} onClose={close} />}
        {dialog === 'people' && <People view={view} myKey={myKey} act={act} onNewKey={onNewKey} onClose={close} />}
      </Problem.Provider>
    </div>
  )
}

function Todo({ done, title, text, children }: { done: boolean; title: string; text: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col items-start bg-[#1d1b1a] p-5">
      <p className="text-[17px]">{title}{done && <span className="text-[#7fd0c3]">, done</span>}</p>
      <p className="mb-4 mt-1 text-bone/65">{text}</p>
      {!done && <div className="mt-auto">{children}</div>}
    </li>
  )
}
