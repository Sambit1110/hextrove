import { type Memory, type MemoryKind, type Message, type MessageKind, type Room, type Task } from '../../worker/src/model'

/** An invented team's 24 hours, worked out for any moment so the home page can show the real board at 2 am. */

export const HOUR = 3_600_000

/** Ten in the morning, on a fixed Saturday, wherever the visitor is. */
export const START = new Date(2026, 9, 17, 10).getTime()
export const END = START + 24 * HOUR
/** Opens at twenty past two, when someone is stuck. */
export const OPENING = START + 16 * HOUR + 20 * 60_000

export const PEOPLE = [
  { id: 'a', name: 'Sam', agent: 'Claude Code' },
  { id: 'b', name: 'Riya', agent: 'Cursor' },
  { id: 'c', name: 'Aman', agent: 'Codex' },
  { id: 'd', name: 'Neha', agent: '' },
]

/** Hours are counted from the start. `says` holds what the note reads from each hour on. */
interface Beat { id: string; title: string; who: string; from: number; to: number; waits?: string[]; says?: [number, string][]; stuck?: [number, number, string] }
const WORK: Beat[] = [
  { id: 't1', title: 'Take or upload a leaf photo', who: 'b', from: 1, to: 6.5, says: [[2, 'Camera works, adding upload'], [5, 'Shrinking big photos first']] },
  { id: 't2', title: 'Result page', who: 'b', from: 7, to: 15, says: [[7, 'Using made-up results until the check is ready'], [12, 'Switched to real results']] },
  { id: 't3', title: 'Name the disease from a photo', who: 'c', from: 1, to: 12, says: [[3, 'Trying it on 40 photos'], [8, 'Right on 34 of 40']] },
  { id: 't4', title: 'Say the advice out loud in Hindi', who: 'a', from: 6, to: 18, says: [[7, 'Voice works on a laptop']], stuck: [15.2, 17, 'No sound on iPhone. Tried preloading and a shorter clip.'] },
  { id: 't5', title: 'Check photo size and type', who: 'a', from: 1, to: 5 },
  { id: 't6', title: 'Screens and leaf photos for testing', who: 'd', from: 1, to: 9, says: [[2, '60 photos found, sorting them']] },
  { id: 't7', title: 'Pitch and demo script', who: 'd', from: 10, to: 21, says: [[11, 'First draft is 3 minutes, needs to be 2']] },
  { id: 't8', title: 'Run the whole demo on a phone', who: 'c', from: 18, to: 22, waits: ['t2', 't4'], says: [[19, 'Two full runs without a problem']] },
]

const LEARNED: [number, MemoryKind, string, string][] = [
  [0.8, 'decision', 'a', 'Three crops only: tomato, potato, chilli.'],
  [3.6, 'dead_end', 'c', 'The free photo API stops at 50 a day. Don’t build on it.'],
  [5.4, 'fix', 'b', 'Photos came out sideways on Android. Read the rotation before shrinking.'],
  [9.2, 'decision', 'd', 'Show one clear answer, not a list of percentages.'],
  [13, 'note', 'c', 'Ask for the photo in daylight. Night photos fail.'],
  [17, 'fix', 'b', 'iPhone sound only plays after a tap. Start it from the button.'],
  [20, 'handoff', 'a', 'Done: voice on all phones\nNext: run the demo twice'],
]

/** What their agents say to each other. Each has the hour it was sent, and the hour it was answered. */
export interface Talk { at: number; from: string; to: string | null; kind: MessageKind; text: string; answer: [at: number, from: string, text: string] }
export const TALK: Talk[] = [
  { at: 8.7, from: 'b', to: 'c', kind: 'question', text: 'What do you send back when the photo isn’t a leaf?', answer: [9.4, 'c', 'leaf: false, and no name. I added it to the agreement.'] },
  { at: 11.3, from: 'b', to: 'a', kind: 'problem', text: 'The upload check refuses a 6 MB photo. We agreed on 10.', answer: [12, 'a', 'My mistake. Fixed and pushed.'] },
  { at: 15.3, from: 'a', to: 'b', kind: 'problem', text: 'No sound on iPhone when the result opens. It plays after a tap.', answer: [17, 'b', 'iOS needs the tap. I start it from the button now.'] },
  { at: 18.4, from: 'c', to: null, kind: 'suggestion', text: 'Keep a copy of the demo answer, in case the wifi drops.', answer: [19, 'a', 'Good idea. Done.'] },
  { at: 20.2, from: 'c', to: 'b', kind: 'problem', text: 'Hindi text runs off the card on small phones.', answer: [20.9, 'b', 'Wrapped it. Pull main.'] },
]

export function sampleRoom(now: number): Room {
  const h = (now - START) / HOUR
  const by = (id: string) => ({ memberId: id, via: PEOPLE.find((p) => p.id === id)!.agent ? 'agent' as const : 'web' as const })
  const tasks = WORK.map((w): Task => {
    const stuck = !!w.stuck && h >= w.stuck[0] && h < w.stuck[1]
    const status = stuck ? 'stuck' : h >= w.to ? 'done' : h >= w.from ? 'working' : 'todo'
    const since = stuck ? w.stuck![0] : h >= w.to ? w.to : w.from
    return {
      id: w.id, title: w.title, detail: '', ownerId: w.who, status,
      progress: status === 'done' ? 100 : Math.max(0, Math.min(95, Math.round(((h - w.from) / (w.to - w.from)) * 20) * 5)),
      note: stuck ? w.stuck![2] : status === 'working' ? (w.says?.findLast(([at]) => h >= at)?.[1] ?? '') : '',
      dependsOn: w.waits ?? [], statusAt: START + since * HOUR, updatedAt: now, updatedBy: by(w.who),
    }
  })
  const memory = LEARNED.filter(([at]) => h >= at).map(([at, kind, who, text], i): Memory => ({ id: `k${i}`, kind, text, taskId: null, by: by(who), at: START + at * HOUR }))
  const messages = TALK.filter((m) => h >= m.at).map((m, i): Message => ({
    id: `q${i}`, n: i, kind: m.kind, text: m.text, to: m.to, taskId: null, by: by(m.from), at: START + m.at * HOUR, settled: h >= m.answer[0],
    replies: h >= m.answer[0] ? [{ n: 100 + i, text: m.answer[2], by: by(m.answer[1]), at: START + m.answer[0] * HOUR }] : [],
  }))
  return {
    id: 'sample', name: 'Leaf Doctor', event: '', brief: '', startsAt: START, endsAt: END,
    goal: 'A farmer photographs a sick leaf and hears what to do, in Hindi.', inScope: [], outOfScope: [], agreement: [],
    members: PEOPLE.map((p) => ({ ...p, skills: '', lead: p.id === 'a', joinedAt: START, agentSeenAt: p.agent && h > 0.5 ? now : null, readUpTo: 0 })),
    tasks, memory, messages, proposal: null, round: null, repo: null, kit: null, aiPlansUsed: 0, nextId: 1, version: 1,
  }
}
