import { useState, type FormEvent } from 'react'
import { setupTask, type Room } from '../../worker/src/model'
import type { Act } from './api'
import { Button, Dialog, Field, Input, Section } from './ui'

const link = 'underline decoration-bone/30 underline-offset-4 hover:decoration-bone'
const out = { target: '_blank', rel: 'noreferrer' } as const
const short = (url: string) => url.replace('https://github.com/', '')
/** Branch names are plain letters, numbers, dashes and slashes, so they fit in an address as they are. */
export const branchUrl = (room: Room, branch: string) => `${room.repo!.url}/tree/${branch}`

/** The one place everyone's code goes. The room keeps the link; agents push with their own person's GitHub sign-in. */
export function TeamCode({ room, onAdd }: { room: Room; onAdd(): void }) {
  const { repo } = room
  if (!repo) return (
    <Section title="Team code">
      <p className="text-bone/60">Share one GitHub repository, so everyone’s agent builds the same project instead of separate ones.</p>
      <Button className="mt-3" onClick={onAdd}>Add GitHub link</Button>
    </Section>
  )
  const busy = room.tasks.filter((t) => t.branch && t.branch !== 'main' && t.status !== 'done')
  const first = setupTask(room)
  return (
    <Section title="Team code" action={<Button kind="quiet" className="-mr-3" onClick={onAdd}>Change</Button>}>
      <p className="break-words text-[17px]"><a href={repo.url} {...out} className={link}>{short(repo.url)}</a></p>
      <p className="mt-1 text-[15px] text-bone/60">
        {first && first.status !== 'done'
          ? `${room.members.find((m) => m.id === first.ownerId)?.name ?? 'Someone'} puts the starter project in first. Then everyone else begins.`
          : 'Each task has its own branch. Pieces that work go into main, which everyone builds on.'}
      </p>
      {busy.length > 0 && (
        <ul className="mt-3 space-y-1.5 text-[15px]">
          {busy.map((t) => (
            <li key={t.id} className="break-words leading-snug">
              <a href={branchUrl(room, t.branch!)} {...out} className={link}>{t.branch}</a>
              <span className="text-bone/60">, {room.members.find((m) => m.id === t.ownerId)?.name ?? 'nobody'}</span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

export function TeamCodeSetup({ room, you, act, onClose }: { room: Room; you: string; act: Act; onClose(): void }) {
  const { repo } = room
  const [url, setUrl] = useState(repo?.url ?? '')
  // stays on the invite step after saving, because without it nobody else's agent can push
  const [saved, setSaved] = useState(false)
  const mayChange = !repo || repo.by.memberId === you || !!room.members.find((m) => m.id === you)?.lead
  const others = room.members.filter((m) => m.agent && m.id !== you).map((m) => m.name)
  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (await act({ type: 'setRepo', url })) setSaved(true)
  }
  if (repo && (saved || !mayChange)) return (
    <Dialog title={saved ? 'Now let your team in' : 'Team code'} onClose={onClose}>
      <div className="space-y-4 text-[16px] leading-relaxed">
        {saved && <p>{others.length ? `GitHub refuses ${others.join(', ')} until you invite them. ` : 'GitHub refuses your teammates until you invite them. '}<a href={`${repo.url}/settings/access`} {...out} className={link}>Invite people on GitHub</a>, using their GitHub usernames.</p>}
        <p>{saved ? 'Each of them then opens' : 'Your code goes in'} <a href={saved ? `${repo.url}/invitations` : repo.url} {...out} className={link}>{short(repo.url)}{saved && '/invitations'}</a>{saved ? ' and accepts. They also need to be signed in to GitHub on the computer their agent runs on.' : `. ${room.members.find((m) => m.id === repo.by.memberId)?.name ?? 'Someone who left'} added it. They or the person who started the room can change it.`}</p>
        {saved && <p className="text-bone/70">Every agent reads the link and how to share the code from the team brief. You don’t have to explain it to them.</p>}
        <Button kind="main" onClick={onClose}>Done</Button>
      </div>
    </Dialog>
  )
  const name = room.name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return (
    <Dialog title="Share one GitHub repository" onClose={onClose}>
      <form onSubmit={(e) => void save(e)} className="space-y-5 text-[16px] leading-relaxed">
        {!repo && (
          <p>One person does this for the team. <a href={`https://github.com/new?name=${name || 'our-project'}&visibility=private`} {...out} className={link}>Create a repository on GitHub</a>, leave it empty, then paste its link here. Private is fine, but check whether your hackathon wants it public when you submit.</p>
        )}
        <Field label="Link to the repository">{(id) => <Input id={id} inputMode="url" autoComplete="off" spellCheck={false} placeholder="https://github.com/your-name/your-project" maxLength={300} value={url} onChange={(e) => setUrl(e.target.value)} autoFocus />}</Field>
        <p className="text-[15px] text-bone/65">Hextrove only keeps the link. It can’t see or change your code.</p>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" kind="main" disabled={!url.trim() || url.trim() === repo?.url}>Save link</Button>
          {repo && <Button kind="quiet" onClick={async () => { if (await act({ type: 'setRepo', url: '' })) onClose() }}>Remove link</Button>}
        </div>
      </form>
    </Dialog>
  )
}
