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
const now = Date.now()
const SEED: Idea[] = [
  { id: 's1', title: 'Split bills without the awkward maths', pitch: 'Snap the receipt, tap who had what, everyone gets a payment link. Done before the waiter comes back.', category: 'Money', author: 'Priya', votes: 214, builders: 9, status: 'building', createdAt: now - 21 * DAY },
  { id: 's2', title: 'A habit tracker that forgives you', pitch: 'Miss a day and it adjusts the plan instead of breaking your streak. Built for real life, not perfect people.', category: 'Health', author: 'Marcus', votes: 187, builders: 14, status: 'reviewing', createdAt: now - 16 * DAY },
  { id: 's3', title: 'Language practice with your own photos', pitch: 'Point it at your kitchen, your street, your desk. It teaches you the words for what you actually see every day.', category: 'Learning', author: 'Léa', votes: 162, builders: 6, status: 'open', createdAt: now - 12 * DAY },
  { id: 's4', title: 'Shared grocery list that knows the aisle', pitch: 'Household list that sorts itself by the layout of your usual store, so nobody walks back for the milk.', category: 'Productivity', author: 'Tomás', votes: 141, builders: 11, status: 'open', createdAt: now - 9 * DAY },
  { id: 's5', title: 'Plant care from one photo', pitch: 'Take a photo, get the species, a watering schedule and a warning before the leaves go yellow.', category: 'Fun', author: 'Aiko', votes: 118, builders: 21, status: 'shipped', createdAt: now - 40 * DAY },
  { id: 's6', title: 'Group plans without the 200-message chat', pitch: 'Propose a time and place, friends tap yes or suggest another. The app picks the winner and books it.', category: 'Social', author: 'Dev', votes: 96, builders: 4, status: 'open', createdAt: now - 4 * DAY },
  { id: 's7', title: 'Subscription radar', pitch: 'Finds every subscription in your bank feed and reminds you three days before each one renews.', category: 'Money', author: 'Hannah', votes: 88, builders: 17, status: 'open', createdAt: now - 2 * DAY },
  { id: 's8', title: 'Wind-down mode for your whole phone', pitch: 'At 10pm everything goes greyscale, notifications batch until morning and the alarm is already set.', category: 'Health', author: 'Sam', votes: 63, builders: 3, status: 'open', createdAt: now - 1 * DAY },
]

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

/** Browser-only backend used by the preview. */
export const localBackend: IdeasBackend = {
  async load() { return readJSON<Idea[]>(KEY, SEED) },
  async add(idea) { writeJSON(KEY, [idea, ...readJSON<Idea[]>(KEY, SEED)]) },
  async vote(id, d) { writeJSON(KEY, readJSON<Idea[]>(KEY, SEED).map((i) => (i.id === id ? { ...i, votes: i.votes + d } : i))) },
  async build(id, d) { writeJSON(KEY, readJSON<Idea[]>(KEY, SEED).map((i) => (i.id === id ? { ...i, builders: Math.max(0, i.builders + d) } : i))) },
}

export type SortMode = 'top' | 'new' | 'building'

export function useIdeas(backend: IdeasBackend = localBackend) {
  const [ideas, setIdeas] = useState<Idea[]>(SEED)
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
