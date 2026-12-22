import { useState } from 'react'
import { span, type RoomView } from '../../worker/src/model'
import { AGENTS, setup, type Agent } from './agents'
import { Choice, CopyBlock, Dialog, Field } from './ui'

/** Gives your coding agent the room. The command holds your own key, so it acts as you. */
export function Connect({ view, myKey, now, onClose }: { view: RoomView; myKey: string; now: number; onClose(): void }) {
  const me = view.room.members.find((m) => m.id === view.you)!
  const [agent, setAgent] = useState<Agent>(() => AGENTS.find((a) => a === me.agent) ?? (me.agent ? 'Another agent' : 'Claude Code'))
  const s = setup(agent, myKey)
  return (
    <Dialog title="Connect your coding agent" onClose={onClose}>
      <div className="space-y-6">
        <Field label="Which one do you use?">{(id) => (
          <Choice id={id} value={agent} onChange={(e) => setAgent(e.target.value as Agent)}>{AGENTS.map((a) => <option key={a}>{a}</option>)}</Choice>
        )}</Field>
        <div>
          <p className="mb-2">{s.where}</p>
          <CopyBlock text={s.text} label={`Setup for ${agent}`} />
          {s.tip && <p className="mt-3 text-[15px] text-bone/80">{s.tip}</p>}
          <p className="mt-2 text-sm text-bone/60">This contains your personal key. Don’t share it or commit it. Each teammate connects with their own.</p>
        </div>
        <div>
          <p className="mb-2">Then tell your agent:</p>
          <CopyBlock text="Read the Hextrove team brief and start on my first task. Keep the board up to date as you go. If something in a teammate’s part is broken or unclear, message their agent through the room, and answer the messages you get." label="First message for your agent" />
        </div>
        <p role="status" className="flex items-center gap-2.5 border-t border-bone/12 pt-5">
          <span aria-hidden className={`size-2 rounded-full ${me.agentSeenAt ? 'bg-[#4fb6a6]' : 'border border-bone/60'}`} />
          {me.agentSeenAt ? `Connected. Last seen ${now - me.agentSeenAt < 60_000 ? 'just now' : `${span(now - me.agentSeenAt)} ago`}.` : 'Waiting to hear from your agent.'}
        </p>
      </div>
    </Dialog>
  )
}
