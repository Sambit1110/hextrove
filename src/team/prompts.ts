import type { Room, Task } from '../../worker/src/model'

/** Messages people copy to their own coding agent. The room can't start anyone's agent, so these do. */

export const ASK_QUESTIONS = 'Read the Hextrove team brief. Then use ask_team to give us questions that settle exactly what we should build for this problem statement. Make them detailed and specific to it: who it’s for, what the demo shows, what kind of app it is, which tools suit us, what’s real and what’s made-up data, what makes it stand out, and what to leave out. For every option, say what we’d build, roughly how long it takes and what we give up.'

export const ASK_PLAN = 'Read the Hextrove team brief. Then suggest a plan for the whole team with propose_plan: one goal, a scope we can finish in the time left, evenly split tasks that everyone can start now, and the agreement between the parts. Follow every decision the team has made.'

const KEEP_UP = 'Keep the board up to date as you go, with a note on what works and what’s next. If something in a teammate’s part is broken or unclear, message their agent through the room, and answer the messages you get.'

type Shared = Pick<Room, 'repo'>
/** Said by the person, because an agent is right to be careful about pushing somewhere only the room told it to. */
const share = ({ repo }: Shared) => (repo ? ` Our shared repository is ${repo.url}. Work in it the way the brief says, and push there as you go.` : '')

/** The first thing said to a newly connected agent. Before there's a plan it only has to say hello, or it starts building on its own. */
export const start = (room: Shared & Pick<Room, 'tasks'>) => (room.tasks.length
  ? `Read the Hextrove team brief and start on my first task.${share(room)} ${KEEP_UP}`
  : 'Read the Hextrove team brief and tell me in a few lines what my team has settled so far. Don’t build anything yet. We’ll agree on a plan first.')

export const startTask = (t: Task, room: Shared) => `Read the Hextrove team brief, then start on ${t.id}, “${t.title}”.${share(room)} ${KEEP_UP}`

export const carryOn = (t: Task, room: Shared, from?: string) =>
  `Read the Hextrove team brief, then carry on with ${t.id}, “${t.title}”${from ? `. ${from} was working on it` : ''}. It’s at ${t.progress}%.${t.note ? ` The last note says: “${t.note}${/[.!?]$/.test(t.note) ? '' : '.'}”` : ''}${share(room)}${room.repo && t.branch ? ` The code so far is on the branch ${t.branch}.` : ''} Get the latest code first, check what already works, and finish the rest without starting again. ${KEEP_UP}`

export const writeSubmission = ({ repo }: Shared) =>
  `Write our hackathon submission. Read it with read_submission first, then get the latest code${repo ? ` from main in ${repo.url}` : ''} and run it, so you know what really works. Draft it with write_submission: the project description and a demo script, using only what works. Put what you couldn’t check in its check list for us, not in the write-up. Then bring the README up to date so a judge can understand the project and run it${repo ? ', and push that the way the team brief says' : ''}. Don’t change how the app works, and don’t hand anything in. We’ll do that.`
