import { AGENTS } from '@/team/agents'

const TROUBLE: [string, string][] = [
  ['Everyone agrees on the idea, then builds a different one.', 'The plan is one goal, what you’re building, and what you’ve agreed not to build.'],
  ['One person has nine tasks. Another is waiting for them.', 'Work is split by what people are good at. You’re warned if it’s uneven or someone can’t start yet.'],
  ['At 4 am the two halves don’t fit together.', 'Before anyone builds, you agree exactly what each part sends and receives. Every agent reads it.'],
  ['Two people lose an hour each to the same bug.', 'When one agent finds a fix or a dead end, it saves it. The others search there first.'],
  ['Someone is stuck and doesn’t say so.', 'Stuck shows on the board, with what they’ve tried and how long it’s been.'],
  ['The demo gets ten minutes of practice.', 'The countdown tells you when to merge, when to stop adding things and when to rehearse.'],
]

export function Trouble() {
  return (
    <section data-title="What it fixes" className="bg-bone px-5 py-24 md:py-36">
      <div className="mx-auto max-w-6xl">
        <h2 className="max-w-3xl font-display text-[clamp(2.4rem,5.4vw,4.6rem)] leading-[1.02] text-soot">Teams rarely lose because of the code</h2>
        <dl className="mt-14 md:mt-20">
          {TROUBLE.map(([wrong, right]) => (
            <div key={wrong} className="grid gap-x-16 gap-y-2 border-t border-line py-7 md:grid-cols-2 md:py-9">
              <dt className="font-display text-[clamp(1.4rem,2.2vw,1.9rem)] leading-snug text-soot">{wrong}</dt>
              <dd className="max-w-lg text-[17px] leading-relaxed text-graphite md:pt-1">{right}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

const STEPS: [string, string][] = [
  ['Start a room', 'Name your team, set the deadline and send the link. Nobody needs an account.'],
  ['Connect your agents', 'Each person gives their coding agent the room with one command or a few lines of setup.'],
  ['Agree on the plan', 'Ask any connected agent to suggest one. Nothing reaches the board until your team accepts it.'],
]

export function Agents() {
  return (
    <section id="agents" data-title="How it works" className="bg-paper px-5 py-24 md:py-36">
      <div className="mx-auto max-w-6xl">
        <h2 className="max-w-3xl font-display text-[clamp(2.4rem,5.4vw,4.6rem)] leading-[1.02] text-soot">Keep the agent you already use</h2>
        <p className="mt-6 max-w-2xl text-[19px] leading-relaxed text-graphite">
          Your agents still write all the code. Through the room, they read the plan before they start, update the board as they go, and share what they learn.
        </p>
        <ol className="mt-16 grid gap-10 md:grid-cols-3">
          {STEPS.map(([name, text], i) => (
            <li key={name} className="border-t border-graphite pt-5">
              <h3 className="font-display text-[1.7rem] leading-tight text-soot">{i + 1}. {name}</h3>
              <p className="mt-3 max-w-sm text-[17px] leading-relaxed text-graphite">{text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-14 text-[17px] text-graphite">Works with {AGENTS.slice(0, 4).join(', ')}, and any other agent that supports remote MCP servers. Teammates who don’t code use the same board in their browser.</p>
      </div>
    </section>
  )
}

const TODAY = ['A plan your team accepts together', 'A live board of who is doing what', 'One memory shared by everyone’s agents', 'An agreement on how the parts fit', 'A countdown with time to merge and rehearse', 'Handoffs, so work can continue when someone sleeps']
const NEXT = ['Progress read from your GitHub commits', 'A warning when two people change the same files', 'A check for passwords and keys before you push', 'Help with the submission, and practice questions from a judge']

export function Status() {
  return (
    <section data-title="What’s ready" className="bg-bone px-5 py-24 md:py-32">
      <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-14 md:grid-cols-2">
        <div>
          <h2 className="font-display text-[2.2rem] text-soot">Ready now</h2>
          <ul className="mt-5 space-y-3 text-[17px] leading-snug text-graphite">{TODAY.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
        <div>
          <h2 className="font-display text-[2.2rem] text-ash">Coming next</h2>
          <ul className="mt-5 space-y-3 text-[17px] leading-snug text-ash">{NEXT.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
        <p className="max-w-2xl border-t border-line pt-6 text-[17px] leading-relaxed text-graphite md:col-span-2">
          A room holds up to 8 people. It deletes itself 30 days after your deadline, or whenever the person who started it deletes it. <a href="/privacy/#rooms" className="underline underline-offset-4">What a room stores</a>
        </p>
      </div>
    </section>
  )
}

export function Also() {
  return (
    <section aria-label="Other work by Hextrove" className="border-t border-line bg-bone px-5 py-10">
      <p className="mx-auto max-w-6xl text-[17px] text-ash">Hextrove also makes free offline apps and takes on custom projects. <a href="/more/" className="text-graphite underline underline-offset-4">See our other work</a></p>
    </section>
  )
}
