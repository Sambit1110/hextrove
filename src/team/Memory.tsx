import { useMemo, useState, type FormEvent } from 'react'
import { LIMITS, MEMORY_KINDS, searchMemory, span, type MemoryKind, type Room } from '../../worker/src/model'
import { cn } from '@/lib/utils'
import type { Act } from './api'
import { Area, Button, Choice, Input, Section } from './ui'

const WORD: Record<MemoryKind, string> = { decision: 'Decision', dead_end: 'Dead end', fix: 'Fix', note: 'Note', handoff: 'Handoff' }
const INK: Record<MemoryKind, string> = { decision: 'text-bone', dead_end: 'text-[#e8b04a]', fix: 'text-[#7fd0c3]', note: 'text-bone/60', handoff: 'text-[#aab3f5]' }

export function MemoryPanel({ room, now, act }: { room: Room; now: number; act?: Act }) {
  const [query, setQuery] = useState('')
  const [all, setAll] = useState(false)
  const [text, setText] = useState('')
  const [kind, setKind] = useState<MemoryKind>('decision')
  const found = useMemo(() => searchMemory(room, query, all || query ? LIMITS.memories : 6), [room, query, all])
  const add = async (e: FormEvent) => {
    e.preventDefault()
    if (text.trim() && await act?.({ type: 'remember', kind, text })) setText('')
  }
  return (
    <Section title="What we know">
      <p className="text-[15px] text-bone/60">Every teammate’s agent reads this, so nobody repeats a mistake.</p>
      {act && (
        <form onSubmit={(e) => void add(e)} className="mt-3 space-y-2">
          <Area aria-label="Something the team should know" rows={2} placeholder="Use UPI test mode. Real mode fails." maxLength={LIMITS.text} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex gap-2">
            <Choice aria-label="What kind" className="min-w-0" value={kind} onChange={(e) => setKind(e.target.value as MemoryKind)}>{MEMORY_KINDS.map((k) => <option key={k} value={k}>{WORD[k]}</option>)}</Choice>
            <Button type="submit" className="shrink-0" disabled={!text.trim()}>Save</Button>
          </div>
        </form>
      )}
      {act && room.memory.length > 6 && <Input type="search" aria-label="Search what we know" placeholder="Search" className="mt-4" value={query} onChange={(e) => setQuery(e.target.value)} />}
      <ul className="mt-4 space-y-3.5">
        {found.map((m) => {
          const who = room.members.find((x) => x.id === m.by.memberId)?.name ?? 'Someone who left'
          return (
            <li key={m.id} className="group text-[15px] leading-snug">
              <p className="whitespace-pre-wrap break-words"><span className={cn('font-medium', INK[m.kind])}>{WORD[m.kind]}.</span> {m.text}</p>
              <p className="mt-0.5 flex items-center justify-between gap-2 text-sm text-bone/65">
                <span>{who}{m.by.via === 'agent' && '’s agent'}, {now - m.at < 60_000 ? 'just now' : `${span(now - m.at)} ago`}</span>
                {act && <button type="button" onClick={() => void act({ type: 'forget', memoryId: m.id })} aria-label={`Delete: ${m.text.slice(0, 40)}`} className="rounded px-1.5 py-0.5 hover:bg-bone/10 hover:text-bone sm:opacity-0 sm:focus-visible:opacity-100 sm:group-hover:opacity-100">Delete</button>}
              </p>
            </li>
          )
        })}
      </ul>
      {query && !found.length && <p className="mt-4 text-bone/60">Nothing about that yet.</p>}
      {!query && !all && room.memory.length > 6 && act && <Button kind="quiet" className="mt-2" onClick={() => setAll(true)}>Show all {room.memory.length}</Button>}
    </Section>
  )
}
