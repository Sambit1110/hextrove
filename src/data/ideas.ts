import { useCallback, useEffect, useMemo, useState } from 'react'

export type IdeaCategory = 'Productivity' | 'Health' | 'Money' | 'Social' | 'Learning' | 'Fun'
export const CATEGORIES: IdeaCategory[] = ['Productivity', 'Health', 'Money', 'Social', 'Learning', 'Fun']

export type IdeaStatus = 'open' | 'reviewing' | 'building' | 'shipped'
export const STATUS_LABEL: Record<IdeaStatus, string> = {
  open: 'Open', reviewing: 'Under review', building: 'Hextrove is building', shipped: 'Shipped',
}

export interface Idea {
  id: string
  title: string
  pitch: string
  category: IdeaCategory
  author: string
  votes: number
  builders: number
  status: IdeaStatus
  createdAt: number
}

/**
 * Storage backend. This preview keeps ideas and votes in the visitor's browser.
 * To share them between everyone, implement this interface against Supabase, Firebase
 * or your own API and pass it to `useIdeas`.
 */
export interface IdeasBackend {
  load(): Promise<Idea[]>
  add(idea: Idea): Promise<void>
  vote(id: string, delta: 1 | -1): Promise<void>
  build(id: string, delta: 1 | -1): Promise<void>
}

const DAY = 86_400_000

const KEY = 'hx-ideas-v1'
const VOTED = 'hx-voted-v1'
const BUILDING = 'hx-building-v1'

function readJSON<T>(k: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(k)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function writeJSON(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* storage unavailable */ }
}

/** Earlier versions came with example ideas (ids s1 to s8). Drop any copies a browser still has. */
const saved = () => readJSON<Idea[]>(KEY, []).filter((i) => !/^s\d$/.test(i.id))

/** Browser-only backend used by the preview. */
export const localBackend: IdeasBackend = {
  async load() { return saved() },
  async add(idea) { writeJSON(KEY, [idea, ...saved()]) },
  async vote(id, d) { writeJSON(KEY, saved().map((i) => (i.id === id ? { ...i, votes: i.votes + d } : i))) },
  async build(id, d) { writeJSON(KEY, saved().map((i) => (i.id === id ? { ...i, builders: Math.max(0, i.builders + d) } : i))) },
}

export type SortMode = 'top' | 'new' | 'building'

export function useIdeas(backend: IdeasBackend = localBackend) {
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [voted, setVoted] = useState<string[]>(() => readJSON<string[]>(VOTED, []))
  const [building, setBuilding] = useState<string[]>(() => readJSON<string[]>(BUILDING, []))

  useEffect(() => { backend.load().then(setIdeas) }, [backend])
  useEffect(() => writeJSON(VOTED, voted), [voted])
  useEffect(() => writeJSON(BUILDING, building), [building])

  const vote = useCallback((id: string) => {
    const has = voted.includes(id)
    const d = has ? -1 : 1
    setVoted((v) => (has ? v.filter((x) => x !== id) : [...v, id]))
    setIdeas((list) => list.map((i) => (i.id === id ? { ...i, votes: i.votes + d } : i)))
    backend.vote(id, d)
    return !has
  }, [voted, backend])

  const toggleBuild = useCallback((id: string) => {
    const has = building.includes(id)
    const d = has ? -1 : 1
    setBuilding((v) => (has ? v.filter((x) => x !== id) : [...v, id]))
    setIdeas((list) => list.map((i) => (i.id === id ? { ...i, builders: Math.max(0, i.builders + d) } : i)))
    backend.build(id, d)
  }, [building, backend])

  const add = useCallback((input: Pick<Idea, 'title' | 'pitch' | 'category' | 'author'>) => {
    const idea: Idea = { ...input, id: `u${Date.now().toString(36)}`, votes: 1, builders: 0, status: 'open', createdAt: Date.now() }
    setIdeas((list) => [idea, ...list])
    setVoted((v) => [...v, idea.id])
    backend.add(idea)
    return idea
  }, [backend])

  const stats = useMemo(() => ({
    ideas: ideas.length,
    votes: ideas.reduce((n, i) => n + i.votes, 0),
    builders: ideas.reduce((n, i) => n + i.builders, 0),
  }), [ideas])

  return { ideas, voted, building, vote, toggleBuild, add, stats }
}

export function sortIdeas(list: Idea[], mode: SortMode) {
  const copy = [...list]
  if (mode === 'top') return copy.sort((a, b) => b.votes - a.votes)
  if (mode === 'new') return copy.sort((a, b) => b.createdAt - a.createdAt)
  return copy.filter((i) => i.builders > 0).sort((a, b) => b.builders - a.builders)
}

export function ago(ts: number) {
  const d = Math.floor((Date.now() - ts) / DAY)
  if (d <= 0) return 'today'
  if (d === 1) return 'yesterday'
  if (d < 30) return `${d} days ago`
  return `${Math.floor(d / 30)} mo ago`
}

export function briefFor(i: Idea) {
  return `# ${i.title}

${i.pitch}

- Category: ${i.category}
- Suggested by: ${i.author} on the Hextrove ideas board
- Licence: free to build (CC0). No permission or credit needed.

## First version
- [ ] The one screen that solves the core problem
- [ ] Sign-in only if the app truly needs it
- [ ] Put it in front of 5 people this week
`
}
