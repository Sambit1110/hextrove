import { useEffect, useState } from 'react'
import { kitStory } from '../../worker/src/kit'
import { setupTask, waitingOn, type Room } from '../../worker/src/model'
import { AddTask, Board } from './Board'
import { Connect } from './Connect'
import { Decide, DecideStart, Decided } from './Decide'
import { MemoryPanel } from './Memory'
import { Messages } from './Messages'
import { NightLine, skyAt } from './NightLine'
import { People } from './People'
import { Agreement, PlanMaker, PlanReview, PlanSummary } from './Plan'
import { CopyWriteUp, Submission, timeToSubmit } from './Submission'
import { TeamCode, TeamCodeSetup } from './TeamCode'
import { useAlerts } from './alerts'
import { TOO_MANY, dropRoom, inviteLink, saveRoom, useCopy, useNow, useRoom } from './api'
import { Problem } from './problem'
import { startTask } from './prompts'
import { Button, Section } from './ui'

export function RoomPage({ myKey, onLeave, onNewKey }: { myKey: string; onLeave(): void; onNewKey(key: string): void }) {
  const live = useRoom(myKey)
  const { view, gone, act } = live
  const now = useNow()
  const { copied, copy } = useCopy()
  const [dialog, setDialog] = useState<'decide' | 'plan' | 'connect' | 'people' | 'code' | null>(null)
  const { clearError } = live
  const close = () => { clearError(); setDialog(null) }
  const name = view?.room.name
  const event = view?.room.event
  const endsAt = view?.room.endsAt
  const alerts = useAlerts(view)
  const { count } = alerts

  useEffect(() => {
    if (!name) return
    saveRoom({ key: myKey, name, event, endsAt })
  }, [myKey, name, event, endsAt])
  useEffect(() => {
    if (!name) return
    document.title = `${count ? `(${count}) ` : ''}${name} | Hextrove`
    return () => { document.title = 'Team room | Hextrove' }
  }, [name, count])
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
  const { round } = room
  const asking = round && !round.finishedAt
  // the rest of the page only helps once there is something to build
  const started = !!room.goal || room.tasks.length > 0
  // the agent wrote the questions while this person was still reading how to ask for them
  const shown = dialog === 'decide' && asking ? null : dialog

  return (
    <Problem.Provider value={live.error}>
    <div className="mx-auto max-w-[88rem] px-5 pb-24 pt-4 md:px-8">
      {/* the sky outside right now, behind the countdown */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-16 -z-10 h-[30rem] transition-colors duration-[2s] [mask-image:linear-gradient(#000,transparent)]" style={{ backgroundColor: `color-mix(in oklab, ${skyAt(now)} 34%, #151413)`, opacity: 0.75 }} />
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="min-w-0 break-words font-display text-[1.7rem] leading-tight">{room.name}{room.event && <span className="text-bone/60">, {room.event}</span>}</h1>
        <div className="-mx-3 flex flex-wrap">
          {count > 0 && <Button kind="quiet" className="text-[#f6dca8]" onClick={() => document.getElementById('messages')?.scrollIntoView({ block: 'center' })}><span aria-hidden className="size-2 rounded-full bg-[#e8b04a]" />{count === 1 ? '1 new message' : `${count} new messages`}</Button>}
          <Button kind="quiet" onClick={() => void copy(inviteLink(view.invite), 'invite')}><span aria-live="polite">{copied === 'invite' ? 'Link copied' : 'Copy invite link'}</span></Button>
          <Button kind="quiet" onClick={() => setDialog('connect')}>Connect agent</Button>
          <Button kind="quiet" onClick={() => setDialog('people')}><span className="max-sm:hidden">People and settings</span><span className="sm:hidden">Settings</span></Button>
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
          <Todo done={!!room.goal || !!room.proposal || !!round?.finishedAt} title="Decide what to build" text={asking ? 'The questions are below. Everyone answers from their own screen.' : 'Answer a few questions together. Your answers become the plan.'}>
            {!asking && <div className="flex flex-wrap gap-2"><Button onClick={() => setDialog('decide')}>Start the questions</Button><Button kind="quiet" onClick={() => setDialog('plan')}>Skip to the plan</Button></div>}
          </Todo>
        </ul>
      )}

      {asking && <div className="mt-8"><Decide key={round.at} room={room} round={round} you={you} act={act} /></div>}
      {round?.finishedAt && !room.goal && !room.proposal && <div className="mt-8"><Decided room={room} round={round} /></div>}
      {room.proposal && <div className="mt-8"><PlanReview key={room.proposal.at} proposal={room.proposal} room={room} warnings={warnings} act={act} /></div>}

      {!room.repo && !!room.goal && !timeToSubmit(room, now) && room.tasks.length > 0 && room.members.filter((m) => m.agent).length > 1 && (
        <Strip title="Next for the team: one place for your code" text="Add a GitHub repository before anyone builds, so every agent works on the same project."><Button kind="main" onClick={() => setDialog('code')}>Add GitHub link</Button></Strip>
      )}
      <NextUp room={room} you={you} />
      {!!room.goal && timeToSubmit(room, now) && (room.kit && kitStory(room.kit)
        ? <Strip title="Your submission is drafted" text="Read it through, check what’s listed, then copy it into your hackathon’s form."><Button kind="main" onClick={toSubmission}>Go to the submission</Button></Strip>
        : <Strip title="Next for the team: write the submission" text={me?.agentSeenAt ? 'One person does this. Your agent drafts it from what works, then everyone reads it.' : 'One person does this, before the last hour.'}>{me?.agentSeenAt ? <CopyWriteUp room={room} kind="main" /> : <Button kind="main" onClick={toSubmission}>Go to the submission</Button>}</Strip>
      )}

      {/* two columns, or one on a phone: what people are doing and saying first, what's looked up now and then last */}
      <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <div className="contents lg:block lg:space-y-12">
          <Section title="Who’s doing what" className="order-1">
            <Board room={room} you={you} now={now} act={act} />
            <AddTask room={room} you={you} act={act} />
          </Section>
          {(started || room.agreement.length > 0) && <div className="order-6"><Agreement room={room} act={act} /></div>}
          {(started || room.kit) && <div id="submission" className="order-7 scroll-mt-6"><Submission room={room} you={you} act={act} /></div>}
        </div>
        <div className="contents lg:block lg:space-y-12">
          {(room.goal || (round && !room.proposal)) && <div className="order-3"><PlanSummary room={room} onPlan={() => setDialog('plan')} onDecide={() => setDialog('decide')} /></div>}
          <div className="order-4"><TeamCode room={room} onAdd={() => setDialog('code')} /></div>
          <div id="messages" className="order-2 scroll-mt-6"><Messages room={room} you={you} now={now} act={act} alerts={alerts} /></div>
          <div className="order-5"><MemoryPanel room={room} now={now} act={act} /></div>
        </div>
      </div>

      {shown === 'decide' && <DecideStart view={view} act={act} onConnect={() => setDialog('connect')} onClose={close} />}
      {shown === 'plan' && <PlanMaker view={view} act={act} draftPlan={live.draftPlan} onClose={close} />}
      {shown === 'connect' && <Connect view={view} myKey={myKey} now={now} onClose={close} />}
      {shown === 'code' && <TeamCodeSetup room={room} you={you} act={act} onClose={close} />}
      {shown === 'people' && <People view={view} myKey={myKey} act={act} blocked={alerts.notifying === 'blocked'} onNewKey={onNewKey} onClose={close} />}
    </div>
    </Problem.Provider>
  )
}

const toSubmission = () => document.getElementById('submission')?.scrollIntoView()

/** The plan is in and your agent is connected: the one thing left is telling it to begin. */
function NextUp({ room, you }: { room: Room; you: string }) {
  const { copied, copy } = useCopy()
  const me = room.members.find((m) => m.id === you)
  const mine = room.tasks.filter((t) => t.ownerId === you)
  const next = mine.find((t) => t.status === 'todo' && !waitingOn(room, t).length)
  if (!me?.agent || !me.agentSeenAt || mine.some((t) => t.status === 'working' || t.status === 'stuck')) return null
  const first = setupTask(room)
  if (!next && first && first.status !== 'done' && mine.some((t) => t.status === 'todo')) {
    const who = room.members.find((m) => m.id === first.ownerId)?.name
    return <Strip title={`${who ? `${who} is` : 'Someone needs to be'} setting up the shared project`} text="Your first task opens as soon as it’s in. It should take under 30 minutes." />
  }
  if (!next) return null
  return (
    <Strip title={`Next for you: ${next.title}`} text={next.id === first?.id ? 'The others are waiting for this one. Paste this message to your agent and it starts.' : 'Paste this message to your agent and it starts.'}>
      <Button kind="main" onClick={() => void copy(startTask(next, room))}><span aria-live="polite">{copied ? 'Copied' : 'Copy message for my agent'}</span></Button>
    </Strip>
  )
}

function Strip({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl bg-bone/[.07] p-5">
      <p className="min-w-0 flex-1 basis-64 text-[17px] leading-snug">{title}<span className="mt-1 block text-[15px] text-bone/65">{text}</span></p>
      {children}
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
