import { useState, type FormEvent } from 'react'
import { KIT, KIT_KEYS, isLink, kitGaps, kitStory, type KitKey } from '../../worker/src/kit'
import { milestones, type Room } from '../../worker/src/model'
import { useCopy, type Act } from './api'
import { writeSubmission } from './prompts'
import { Area, Button, Input, Section } from './ui'

const link = 'underline decoration-bone/30 underline-offset-4 hover:decoration-bone'

/** From here on the team should be finishing, so the page starts asking for it. */
export const timeToSubmit = (room: Room, now: number) => now < room.endsAt && now >= milestones(room).find((m) => m.id === 'freeze')!.at

export function CopyWriteUp({ room, kind }: { room: Room; kind?: 'main' | 'plain' }) {
  const { copied, copy } = useCopy()
  return <Button kind={kind} onClick={() => void copy(writeSubmission(room))}><span aria-live="polite">{copied ? 'Copied' : 'Copy message for my agent'}</span></Button>
}

/** What the team hands in. An agent drafts it, people fix it, then copy each box into the hackathon's own form. */
export function Submission({ room, you, act }: { room: Room; you: string; act: Act }) {
  const [editing, setEditing] = useState<KitKey | null>(null)
  const [byHand, setByHand] = useState(false)
  const { copied, copy } = useCopy()
  const { kit } = room
  const agent = !!room.members.find((m) => m.id === you)?.agentSeenAt

  if (!kit && !byHand) return (
    <Section title="Submission">
      <p className="max-w-[60ch] text-bone/60">When the demo works, one person’s agent writes the project description and a demo script from what your team really built. You correct it, then copy each part into your hackathon’s form.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {agent && <CopyWriteUp room={room} />}
        <Button kind={agent ? 'quiet' : 'plain'} onClick={() => setByHand(true)}>Write it ourselves</Button>
      </div>
    </Section>
  )
  const story = kit ? kitStory(kit) : ''
  const gaps = kit ? kitGaps(room) : []
  return (
    <Section title="Submission" action={story && <Button kind="quiet" className="-mr-3" onClick={() => void copy(story, 'story')}><span aria-live="polite">{copied === 'story' ? 'Copied' : 'Copy description'}</span></Button>}>
      <p className="max-w-[60ch] text-[15px] text-bone/60">Copy each part into your hackathon’s form. Nothing is sent from here. If the form has one big box, use Copy description.</p>

      {kit && (gaps.length > 0 || kit.doubts.length > 0) && (
        <div className="mt-4 rounded-xl bg-[#e8b04a]/12 p-4 text-[15px] leading-snug">
          <h3 className="text-[17px] text-[#f6dca8]">Check before you hand it in</h3>
          <ul className="mt-2 divide-y divide-bone/10">
            {kit.doubts.map((d) => (
              <li key={d.id} className="flex items-start justify-between gap-4 py-2">
                <span className="min-w-0 break-words pt-1">{d.text}</span>
                <Button kind="quiet" className="shrink-0" aria-label={`Mark checked: ${d.text}`} onClick={() => void act({ type: 'clearDoubt', doubtId: d.id })}>Mark checked</Button>
              </li>
            ))}
            {gaps.map((g) => <li key={g} className="break-words py-3">{g}</li>)}
          </ul>
        </div>
      )}

      <ul className="mt-4 border-t border-bone/15">
        {KIT_KEYS.map((k) => (
          <li key={k} className="grid gap-x-6 gap-y-1 border-b border-bone/15 py-4 sm:grid-cols-[9.5rem_minmax(0,1fr)]">
            <h3 className="text-[15px] leading-relaxed text-bone/65">{KIT[k].label}</h3>
            {editing === k
              ? <Editor room={room} k={k} act={act} onClose={() => setEditing(null)} />
              : <Part room={room} k={k} onEdit={() => setEditing(k)} copied={copied === k} onCopy={(t) => void copy(t, k)} />}
          </li>
        ))}
        {room.repo && (
          <li className="grid gap-x-6 gap-y-1 border-b border-bone/15 py-4 sm:grid-cols-[9.5rem_minmax(0,1fr)]">
            <h3 className="text-[15px] leading-relaxed text-bone/65">Code</h3>
            <div>
              <p className="break-words"><a href={room.repo.url} target="_blank" rel="noreferrer" className={link}>{room.repo.url.replace('https://', '')}</a></p>
              <p className="mt-1 text-[15px] text-bone/60">If judges need to open it, make it public on GitHub first.</p>
              <Button kind="quiet" className="-ml-3 mt-1" onClick={() => void copy(room.repo!.url, 'code')}><span aria-live="polite">{copied === 'code' ? 'Copied' : 'Copy'}</span></Button>
            </div>
          </li>
        )}
      </ul>
      {kit && agent && <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] text-bone/60"><CopyWriteUp room={room} /><span className="min-w-0 flex-1 basis-60">Your agent updates the parts agents wrote. Parts a person wrote stay as they are, unless you empty them.</span></div>}
    </Section>
  )
}

function Part({ room, k, copied, onCopy, onEdit }: { room: Room; k: KitKey; copied: boolean; onCopy(text: string): void; onEdit(): void }) {
  const p = room.kit?.parts[k]
  const { label } = KIT[k]
  if (!p) return <div><Button kind="quiet" className="-ml-3 -mt-1.5" aria-label={`Add: ${label}`} onClick={onEdit}>Add</Button></div>
  const who = room.members.find((m) => m.id === p.by.memberId)?.name ?? 'Someone who left'
  return (
    <div className="min-w-0">
      {isLink(k)
        ? <p className="break-words"><a href={p.text} target="_blank" rel="noreferrer" className={link}>{p.text.replace(/^https?:\/\/|\/$/g, '')}</a></p>
        : <p className="max-w-[68ch] whitespace-pre-wrap break-words leading-relaxed">{p.text}</p>}
      <div className="-ml-3 mt-1 flex flex-wrap items-center">
        <Button kind="quiet" aria-label={`Copy: ${label}`} onClick={() => onCopy(p.text)}><span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span></Button>
        <Button kind="quiet" aria-label={`Edit: ${label}`} onClick={onEdit}>Edit</Button>
        {!isLink(k) && <span className="px-3 text-sm text-bone/60">{p.by.via === 'agent' ? `Drafted by ${who}’s agent` : `Written by ${who}`}</span>}
      </div>
    </div>
  )
}

function Editor({ room, k, act, onClose }: { room: Room; k: KitKey; act: Act; onClose(): void }) {
  // what it was when they started, so saving can tell if someone else changed it since
  const [start] = useState(() => room.kit?.parts[k])
  const [text, setText] = useState(start?.text ?? '')
  const [busy, setBusy] = useState(false)
  const { label, max } = KIT[k]
  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (text === (start?.text ?? '')) { onClose(); return }
    setBusy(true)
    const ok = await act({ type: 'writeKit', parts: { [k]: text }, was: start?.at ?? 0 })
    setBusy(false)
    if (ok) onClose()
  }
  const p = { 'aria-label': label, maxLength: max, value: text, autoFocus: true, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Escape') onClose() } }
  return (
    <form onSubmit={(e) => void save(e)}>
      {'line' in KIT[k] || isLink(k)
        ? <Input {...p} {...(isLink(k) && { inputMode: 'url' as const, placeholder: k === 'video' ? 'https://youtu.be/…' : 'https://your-project.com' })} onChange={(e) => setText(e.target.value)} />
        : <Area {...p} rows={k === 'script' ? 14 : 7} onChange={(e) => setText(e.target.value)} />}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button type="submit" kind="main" disabled={busy}>Save</Button>
        <Button kind="quiet" onClick={onClose}>Cancel</Button>
        {text.length > max * 0.8 && <span className="text-sm text-bone/60">{max - text.length} characters left</span>}
      </div>
    </form>
  )
}
