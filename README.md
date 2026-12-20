<p align="center">
  <a href="https://hextrove.pages.dev">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.png">
      <img src=".github/assets/logo-light.png" alt="Hextrove" width="320">
    </picture>
  </a>
</p>

<p align="center">
  <strong>Finish the hackathon.</strong><br>
  One room for your team and everyone’s coding agent.
</p>

<p align="center">
  <a href="https://hextrove.pages.dev"><img alt="Live site" src="https://img.shields.io/badge/live-hextrove.pages.dev-151413?style=flat-square"></a>
  <img alt="Lighthouse desktop 100" src="https://img.shields.io/badge/lighthouse-100%20desktop%20%C2%B7%2095%20mobile-151413?style=flat-square">
  <img alt="Cloudflare Pages" src="https://img.shields.io/badge/hosted%20on-Cloudflare%20Pages-F38020?style=flat-square&logo=cloudflare&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white">
</p>

<p align="center">
  <a href="https://hextrove.pages.dev"><b>Website</b></a> &nbsp;·&nbsp;
  <a href="#team-rooms"><b>Team rooms</b></a> &nbsp;·&nbsp;
  <a href="#putting-it-online"><b>Put it online</b></a> &nbsp;·&nbsp;
  <a href="#other-work"><b>Other work</b></a> &nbsp;·&nbsp;
  <a href="#getting-started"><b>Run it locally</b></a>
</p>

<p align="center">
  <a href="https://hextrove.pages.dev"><img src=".github/assets/hero.jpg" alt="The Hextrove website: a hackathon table at dusk with two agents passing a message, under the headline Finish the hackathon" width="100%"></a>
</p>

---

## Team rooms

A team room keeps a hackathon team working on the same project. Your own coding agents write the code; the room does the rest.

- **A plan you accept together.** One goal, what’s in, what’s out, and work split by what people are good at. It warns you if the split is uneven or someone can’t start.
- **A live board.** Everyone sees who is doing what, how far along it is, and who is stuck.
- **Agents that talk to each other.** One teammate’s agent can report a problem to another’s, ask a question or suggest a change, and get the answer back.
- **A shared memory.** Decisions, fixes and dead ends that every teammate’s agent can search.
- **An agreement.** Exactly what each part sends and receives, settled before anyone builds.
- **A countdown** that says when to merge, when to stop adding features and when to rehearse.

There are no accounts. A room holds up to 8 people and is deleted 30 days after its deadline.

Coding agents connect over [MCP](https://modelcontextprotocol.io). The room gives each person the setup for Claude Code, Codex, Cursor, OpenCode, or any other agent that supports remote MCP servers.

An agent hears about new messages the next time it uses the room, because every answer from the room says when something came in. It can also wait up to 45 seconds for a reply. The room can’t start an agent that isn’t running.

| Tool | What an agent does with it |
| --- | --- |
| `team_brief` | Reads the goal, scope, agreement, board, messages and what the team has learned |
| `send_message`, `check_messages`, `reply` | Reports a problem, asks or suggests, reads what’s new, and answers |
| `update_task`, `add_task` | Keeps the board current |
| `search_memory`, `remember` | Looks for a known fix or dead end, and saves new ones |
| `propose_plan` | Suggests a plan for the team to accept |
| `hand_off` | Leaves notes so someone else can continue |

**Coming next:** progress from GitHub commits, warnings when two people change the same files, a check for passwords and keys before you push, and help with the submission and judges’ questions.

## Other work

Hextrove also makes free offline apps, and takes on custom and student projects. They live at [hextrove.pages.dev/more](https://hextrove.pages.dev/more/).

### Our apps

| | App | What it does | Platforms | Status |
| :-: | --- | --- | --- | --- |
| 🟡 | **Hexnote** | Notes that link themselves. Mention a note's title and it becomes a link; a map shows how everything connects. Works offline. | Mac · Windows · Linux | **Beta, [download](https://github.com/Sambit1110/hexnote/releases/latest)** · [source](https://github.com/Sambit1110/hexnote) |
| 🟢 | **Hexflow** | Focus timer and daily planner. Plan the day in two minutes, then work in calm, timed blocks. Works offline. | Mac · Windows · Linux | **Beta, [download](https://github.com/Sambit1110/hexflow/releases/latest)** · [source](https://github.com/Sambit1110/hexflow) |
| 🟣 | **Hexvault** | Private files, everywhere. End-to-end encrypted storage for documents and photos, synced across your devices. | Mac · Windows · Linux | In development |

Downloads for Mac and Windows will appear on [hextrove.pages.dev](https://hextrove.pages.dev/more/#apps) as each app is released.

<p align="center">
  <img src=".github/assets/apps.jpg" alt="The Get the apps section: a 3D orbit of app cards with Hexflow in focus and Mac and Windows download buttons" width="100%">
</p>

## The website

This repository is the source of [hextrove.pages.dev](https://hextrove.pages.dev).

- **A front page that lives through a night.** A hackathon table, rendered in 3D once for each light in it. The browser adds the lights up live, so dusk, 3 am and sunrise all come from the same 200 KB of pictures.
- **An example night** you can drag through, drawn with the same components as a real room.
- **3D apps orbit** with one card per app, colour on the app in focus, and download buttons that match the visitor's computer.
- **Motion with restraint:** every animation respects the system's *reduce motion* setting.
- **Fast:** Lighthouse performance **100 on desktop and 95 on mobile**. Fonts are self-hosted, CSS is inlined and nothing below the fold loads early.

### Tech stack

| Area | Tools |
| --- | --- |
| Framework | [React 19](https://react.dev) and [TypeScript](https://www.typescriptlang.org) |
| Build | [Vite 8](https://vite.dev) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com) |
| Animation | [Motion](https://motion.dev) and WebGL 2 |
| Icons | [Lucide](https://lucide.dev) |
| Fonts | [Marcellus](https://fonts.google.com/specimen/Marcellus) and [Geist](https://vercel.com/font), self-hosted via [Fontsource](https://fontsource.org) |
| Team rooms | [Cloudflare Workers](https://workers.cloudflare.com) and Durable Objects, in [`worker/`](worker) |
| Hosting | [Cloudflare Pages](https://pages.cloudflare.com), deployed on every push to `main` |

## Getting started

You need [Node.js](https://nodejs.org) 20.19 or newer (the project pins Node 22).

```bash
git clone https://github.com/Sambit1110/hextrove.git
cd hextrove
npm install
npm run dev
```

Open http://localhost:5173. To use team rooms as well, start their backend in a second terminal:

```bash
cd worker
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Type-check and build the production site into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint the code with oxlint |
| `cd worker && npm test` | Test the team room backend |

## Project structure

```text
hextrove/
├── index.html            # home page
├── team/index.html       # team rooms
├── more/index.html       # apps, custom and student projects
├── public/               # media, privacy policy, headers, short links
├── src/
│   ├── home/             # home page sections and the example night
│   ├── scene/            # the room that is lit live, hour by hour
│   ├── team/             # the team room
│   ├── more/             # the other-work page
│   ├── components/       # header, footer and the older sections
│   ├── data/             # app links and prices
│   └── index.css         # design tokens and global styles
├── worker/
│   ├── src/model.ts      # every rule of a room, as plain functions
│   ├── src/room.ts       # stores one room and sends live updates
│   ├── src/mcp.ts        # the tools coding agents get
│   └── src/planner.ts    # optional AI plans
└── vite.config.ts
```

## Configuration

### Download links

Each app in [`src/data/site.ts`](src/data/site.ts) has a `links` object. A platform with an empty link shows a **Soon** tag. Paste an installer URL to make its button live:

```ts
links: {
  mac: 'https://github.com/Sambit1110/hexflow/releases/latest/download/Hexflow-mac.dmg',
  windows: 'https://github.com/Sambit1110/hexflow/releases/latest/download/Hexflow-windows-setup.exe',
  linux: 'https://github.com/Sambit1110/hexflow/releases/latest/download/Hexflow-linux.AppImage',
}
```

The visitor's own platform is shown first automatically. Set `beta: true` on a product to show a Beta tag and the one-time "first launch" help for unsigned builds.

## Putting it online

The site and the team rooms are deployed separately. Do the rooms first.

**1. Team rooms** run on Cloudflare Workers:

```bash
cd worker
npm install
npx wrangler login
npm run deploy
```

It prints an address such as `https://hextrove-team.<you>.workers.dev`. If the site isn’t at `https://hextrove.pages.dev`, add its address to `SITE_ORIGINS` in [`worker/wrangler.jsonc`](worker/wrangler.jsonc) first.

**2. The site** is on Cloudflare Pages and deploys on every push to `main`.

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Output directory | `dist` |
| Node version | `22` (from [`.node-version`](.node-version)) |

The address from step 1 goes in [`.env.production`](.env.production) as `VITE_TEAM_API`. Without it, the room page says rooms open soon.

**3. AI plans (optional).** Without this, plans come from the team’s own agents. With it, the room has a “Draft a plan with AI” button that uses Claude and is billed to your Anthropic account:

```bash
cd worker
npx wrangler secret put ANTHROPIC_API_KEY
```

Each room gets 5 AI plans, and `AI_PLANS_PER_DAY` in `worker/wrangler.jsonc` limits all rooms together.

## Roadmap

- [x] Launch the Hextrove website
- [x] Performance pass (Lighthouse 98 desktop, 95 mobile)
- [x] Team rooms for hackathons: plan, board, memory, agreement, countdown
- [x] Messages between teammates’ agents
- [ ] GitHub progress, clash warnings and a key check before pushing
- [ ] Submission help and practice with judges’ questions
- [ ] Custom domain: hextrove.com
- [x] Hexnote desktop beta for Mac, Windows and Linux ([latest release](https://github.com/Sambit1110/hexnote/releases/latest))
- [x] Hexflow desktop beta for Mac, Windows and Linux ([latest release](https://github.com/Sambit1110/hexflow/releases/latest))
- [ ] Hexvault beta with end-to-end encryption
- [ ] Mobile apps for iOS and Android

## Contributing

- **Found a bug on the website?** [Open an issue](https://github.com/Sambit1110/hextrove/issues) with steps to reproduce it.

## Credits

- Gallery photos from [Pexels](https://www.pexels.com), free to use under the [Pexels licence](https://www.pexels.com/license/) (photos 6203311, 4065904, 8533737, 28579172, 8092371, 8532927, 5533732).
- The front-page room was modelled for this site and rendered with [three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer).
- Fonts: [Marcellus](https://fonts.google.com/specimen/Marcellus) and [Geist](https://github.com/vercel/geist-font), both under the SIL Open Font License.
- Icons by [Lucide](https://lucide.dev) (ISC licence).
- Slide-out panel adapted from a [21st.dev](https://21st.dev) component.

## License

The website's code is released under the [MIT License](LICENSE). Photos, fonts and icons keep their own licences, listed under [Credits](#credits). The Hextrove name and logo are not covered by the MIT License.

<p align="center">
  <br>
  <a href="https://hextrove.pages.dev">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.png">
      <img src=".github/assets/logo-light.png" alt="Hextrove" width="140">
    </picture>
  </a>
  <br>
  <sub>Software, built well.</sub>
</p>
