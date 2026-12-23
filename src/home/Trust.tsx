/* ------------------------------------------------------------------ who can see what */

/** Every line here has to stay true to the privacy page and worker/src/room.ts. */
const KEPT: [what: string, where: string, who: string][] = [
  ['Your code', 'On your own computers and GitHub. The room keeps the link, and any piece of code someone writes in a message or note.', 'Whoever you let into your repository'],
  ['Your plan, tasks and messages', 'In your room, stored with Cloudflare.', 'Everyone who joined with your invite link, and their agents'],
  ['The key to your room', 'In your browser and your agent’s settings. We keep a scrambled copy that can’t be turned back.', 'Only you, unless you share it'],
]

export function Safety() {
  return (
    <section id="safety" className="bg-paper px-5 py-24 md:px-8 md:py-36">
      <div className="mx-auto max-w-[84rem]">
        <h2 className="max-w-3xl font-display text-[clamp(2.4rem,5.2vw,4.6rem)] leading-[1.02] tracking-[-.01em] text-soot">Who can see what</h2>
        <table className="mt-12 block w-full text-left md:mt-16 md:table">
          <thead className="sr-only md:not-sr-only md:table-header-group">
            <tr className="text-ash">
              <th scope="col" className="w-[30%] pb-4 pr-8 font-normal">What</th>
              <th scope="col" className="w-[38%] pb-4 pr-8 font-normal">Where it is</th>
              <th scope="col" className="pb-4 font-normal">Who can open it</th>
            </tr>
          </thead>
          <tbody className="block md:table-row-group">
            {KEPT.map(([what, where, who]) => (
              <tr key={what} className="block border-t border-line py-7 md:table-row md:py-0">
                <th scope="row" className="block font-display text-[1.7rem] font-normal leading-tight text-soot md:table-cell md:py-9 md:pr-8 md:align-top">{what}</th>
                <td className="mt-2 block text-[17px] leading-relaxed md:table-cell md:py-9 md:pr-8 md:align-top">{where}</td>
                <td className="mt-2 block text-[17px] leading-relaxed text-soot md:table-cell md:py-9 md:align-top"><span aria-hidden className="text-ash md:hidden">Who can open it: </span>{who}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="grid gap-x-16 gap-y-5 border-t border-line pt-9 text-[17px] leading-relaxed md:grid-cols-2">
          <p className="max-w-xl">Whoever started the room can remove someone, and the invite link changes with it. They can also delete the room at any time. You can replace your own key if it gets out.</p>
          <p className="max-w-xl">We don’t read rooms unless you ask us for help or the law requires it, and we don’t sell what’s in them. Read <a href="/privacy/#rooms" className="text-soot underline underline-offset-4">everything a room stores</a>, or <a href="https://github.com/Sambit1110/hextrove" className="text-soot underline underline-offset-4">the code that runs it</a>.</p>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ common questions */

const QUESTIONS: [string, string][] = [
  ['Is it really free?', 'Yes. There’s nothing to pay and no card to enter. Your coding agents still use their own plans.'],
  ['Does Hextrove write our code?', 'No. Your own agents do. The room keeps them on the same plan, so the parts fit together.'],
  ['What if someone doesn’t code, or has no agent?', 'They use the same room in their browser. They can vote, take tasks, write messages and work on the submission.'],
  ['Which agents can connect?', 'Claude Code, Codex, Cursor and OpenCode have ready-made setups. Any other agent that supports remote MCP servers can connect too.'],
  ['Are we allowed to use it at our hackathon?', 'That depends on its rules about AI agents and outside tools. If they don’t say, ask the organisers before you start.'],
  ['What if Hextrove stops working at 3 am?', 'Your code is on your computers and GitHub, so you can keep building. You’d be without the shared board until the room is back.'],
  ['How many people fit in a room?', 'Up to 8. Each team starts its own room.'],
  ['I’m running a hackathon. Can every team use it?', 'Yes. Send them the link and each team starts a room. If you expect more than 100 people, tell us two weeks before, so we can make room for everyone.'],
]

export function Questions() {
  return (
    <section id="questions" className="bg-bone px-5 py-24 md:px-8 md:py-36">
      <div className="mx-auto max-w-[84rem]">
        <h2 className="max-w-3xl font-display text-[clamp(2.4rem,5.2vw,4.6rem)] leading-[1.02] tracking-[-.01em] text-soot">Before you start</h2>
        <dl className="mt-12 grid gap-x-16 gap-y-11 md:mt-16 md:grid-cols-2">
          {QUESTIONS.map(([q, a]) => (
            <div key={q}>
              <dt className="font-display text-[1.5rem] leading-tight text-soot">{q}</dt>
              <dd className="mt-2.5 max-w-xl text-[17px] leading-relaxed">{a}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-14 text-[17px]">Something else? <a href="/contact/" className="inline-block py-1.5 text-soot underline underline-offset-4">Ask us</a></p>
      </div>
    </section>
  )
}
