import { useEffect, useState } from 'react'
import { waitingFor } from '../../worker/src/model'
import { cn } from '@/lib/utils'
import { AddTask, Board } from './Board'
import { Connect } from './Connect'
import { Decide, DecideStart, Decided } from './Decide'
import { ForYou } from './ForYou'
import { MemoryPanel } from './Memory'
import { Messages } from './Messages'
import { NightLine, skyAt } from './NightLine'
import { People } from './People'
import { Agreement, PlanMaker, PlanReview, PlanSummary } from './Plan'
import { RoomNav } from './RoomNav'
import { Steps } from './Steps'
import { Submission } from './Submission'
import { TeamCode, TeamCodeSetup } from './TeamCode'
import { useAlerts } from './alerts'
import { DELETED, TOO_MANY, dropRoom, inviteLink, saveRoom, useCopy, useNow, useRoom } from './api'
import { readKey } from '../../worker/src/keys'
import { goTo } from './go'
import { Problem } from './problem'
import { Button, Section } from './ui'

/** Where a jump lands: clear of the bar on a big screen. */
const part = 'scroll-mt-5 lg:scroll-mt-20'

export function RoomPage({ myKey, onLeave, onNewKey }: { myKey: string; onLeave(): void; onNewKey(key: string): void }) {
  const live = useRoom(myKey)
  const { view, gone, act } = live
  const now = useNow()
  const { copied, copy } = useCopy()
  const [dialog, setDialog] = useState<'decide' | 'plan' | 'connect' | 'people' | 'code' | null>(null)
  // which task is open and which message is being answered, so “For you now” can open them too
  const [task, setTask] = useState<string | null>(null)
  const [answering, setAnswering] = useState<string | null>(null)
  const answer = (id: string) => { setAnswering(id); requestAnimationFrame(() => goTo(`message-${id}`, 'center')) }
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
      <h1 className="font-display text-4xl">{gone === TOO_MANY ? 'Open in too many places' : gone === DELETED ? 'This room is closed' : 'This link doesn’t open a room'}</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-bone/75">{readKey(myKey) ? gone : 'Part of the link is missing. Copy the whole link and open it again, or ask a teammate for the invite link.'}</p>
      {gone === TOO_MANY
        ? <Button kind="main" className="mt-8" onClick={() => location.reload()}>Open it here</Button>
        : <Button kind="main" className="mt-8" onClick={onLeave}>Start or join a room</Button>}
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
    <div className={cn('mx-auto max-w-[88rem] px-5 pb-24 pt-4 md:px-8', started && 'max-lg:[--bar:4rem]')}>
      {/* the sky outside right now, behind the countdown */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-16 -z-10 h-[30rem] transition-colors duration-[2s] [mask-image:linear-gradient(#000,transparent)]" style={{ backgroundColor: `color-mix(in oklab, ${skyAt(now)} 34%, #151413)`, opacity: 0.75 }} />
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="min-w-0 break-words font-display text-[1.7rem] leading-tight">{room.name}{room.event && <span className="text-bone/60">, {room.event}</span>}</h1>
        <div className="-mx-3 flex flex-wrap">
          {count > 0 && <Button kind="quiet" className="text-[#f6dca8]" onClick={() => goTo('messages')}><span aria-hidden className="size-2 rounded-full bg-[#e8b04a]" />{count === 1 ? '1 new message' : `${count} new messages`}</Button>}
          <Button kind="quiet" onClick={() => void copy(inviteLink(view.invite), 'invite')}><span aria-live="polite">{copied === 'invite' ? 'Link copied' : 'Copy invite link'}</span></Button>
          <Button kind="quiet" onClick={() => setDialog('connect')}>Connect agent</Button>
          <Button kind="quiet" onClick={() => setDialog('people')}><span className="max-sm:hidden">People and settings</span><span className="sm:hidden">Settings</span></Button>
        </div>
      </div>

      {!live.online && <p role="status" className="mt-4 rounded-lg bg-[#e8b04a]/15 px-4 py-3 text-[#f6dca8]">Can’t reach the room right now, so this may be out of date. Reconnecting.</p>}
      {live.error && !dialog && (
        <div role="alert" className="fixed inset-x-4 bottom-[calc(1rem+var(--bar,0px))] z-[80] mx-auto flex max-w-xl items-center justify-between gap-4 rounded-xl bg-[#f3dfb2] px-4 py-3 text-soot shadow-2xl">
          <span>{live.error}</span><button type="button" onClick={clearError} className="shrink-0 rounded px-2 py-1 hover:bg-black/10">Close</button>
        </div>
      )}

      <div className="mt-6"><NightLine room={room} now={now} /></div>

      {(alone || unconnected || (!room.goal && !room.proposal && !round)) && (
        <Steps invited={!alone} connected={!unconnected} decided={!!(room.goal || room.proposal || round)} copied={copied === 'todo'}
          onInvite={() => void copy(inviteLink(view.invite), 'todo')} onConnect={() => setDialog('connect')} onQuestions={() => setDialog('decide')} onPlan={() => setDialog('plan')} />
      )}

      {asking && <div className="mt-8"><Decide key={round.at} room={room} round={round} you={you} act={act} /></div>}
      {round?.finishedAt && !room.goal && !room.proposal && <div className="mt-8"><Decided room={room} round={round} /></div>}
      {room.proposal && <div className="mt-8"><PlanReview key={room.proposal.at} proposal={room.proposal} room={room} warnings={warnings} act={act} /></div>}

      <ForYou room={room} you={you} now={now} act={act} onAnswer={answer} onTask={(id) => { setTask(id); goTo(`task-${id}`, 'center') }} onCode={() => setDialog('code')} />
      {started && <RoomNav left={room.endsAt - now} toAnswer={waitingFor(room, you).length} />}

      {/* two columns, or one on a phone: what people are doing and saying first, what's looked up now and then last */}
      <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <div className="contents lg:block lg:space-y-12">
          <div id="tasks" className={cn('order-1', part)}>
            <Section title="Who’s doing what">
              <Board room={room} you={you} now={now} act={act} open={task} onOpen={setTask} />
              <AddTask room={room} you={you} act={act} />
            </Section>
          </div>
          {(started || room.agreement.length > 0) && <div className="order-6"><Agreement room={room} act={act} /></div>}
          {(started || room.kit) && <div id="submission" className={cn('order-7', part)}><Submission room={room} you={you} act={act} /></div>}
        </div>
        <div className="contents lg:block lg:space-y-12">
          <div id="messages" className={cn('order-2', part)}><Messages room={room} you={you} now={now} act={act} alerts={alerts} answering={answering} onAnswering={setAnswering} /></div>
          {(started || (round && !room.proposal)) && <div id="plan" className={cn('order-3', part)}><PlanSummary room={room} onPlan={() => setDialog('plan')} onDecide={() => setDialog('decide')} /></div>}
          <div id="code" className={cn('order-4', part)}><TeamCode room={room} onAdd={() => setDialog('code')} /></div>
          <div id="notes" className={cn('order-5', part)}><MemoryPanel room={room} now={now} act={act} /></div>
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
