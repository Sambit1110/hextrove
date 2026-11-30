<p align="center">
  <a href="https://hextrove.pages.dev">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.png">
      <img src=".github/assets/logo-light.png" alt="Hextrove" width="320">
    </picture>
  </a>
</p>

<p align="center">
  <strong>Software, built well.</strong><br>
  Apps for your phone, your desktop and the web. Many of them start as ideas from people like you.
</p>

<p align="center">
  <a href="https://hextrove.pages.dev"><img alt="Live site" src="https://img.shields.io/badge/live-hextrove.pages.dev-151413?style=flat-square"></a>
  <img alt="Lighthouse desktop 98" src="https://img.shields.io/badge/lighthouse-98%20desktop%20%C2%B7%2095%20mobile-151413?style=flat-square">
  <img alt="Cloudflare Pages" src="https://img.shields.io/badge/hosted%20on-Cloudflare%20Pages-F38020?style=flat-square&logo=cloudflare&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white">
</p>

<p align="center">
  <a href="https://hextrove.pages.dev"><b>Website</b></a> &nbsp;·&nbsp;
  <a href="#our-apps"><b>Apps</b></a> &nbsp;·&nbsp;
  <a href="#ideas-from-you"><b>Ideas board</b></a> &nbsp;·&nbsp;
  <a href="#roadmap"><b>Roadmap</b></a> &nbsp;·&nbsp;
  <a href="#getting-started"><b>Run it locally</b></a>
</p>

<p align="center">
  <a href="https://hextrove.pages.dev"><img src=".github/assets/hero.jpg" alt="The Hextrove website: a black and white video of hands typing, under the headline Software, built well" width="100%"></a>
</p>

---

## About Hextrove

Hextrove is a small studio that makes consumer apps for **iPhone, Android, Mac, Windows and the web**.

We build in the open. Anyone can suggest an app on our [ideas board](https://hextrove.pages.dev/#ideas), the community votes, and we build the favourites. Every idea on the board is free for anyone to take and build themselves.

**Our principles**

- **Useful first.** Every app solves one clear problem, well.
- **No clutter, no dark patterns.** Calm interfaces that respect your time and attention.
- **Your data is yours.** Private by default, encrypted where it matters.
- **Shaped by our users.** The roadmap comes from what people actually ask for.

## Our apps

| | App | What it does | Platforms | Status |
| :-: | --- | --- | --- | --- |
| 🟡 | **Hexnote** | Notes that link themselves. Mention a note's title and it becomes a link; a map shows how everything connects. Works offline. | Mac · Windows · Linux | **Beta, [download](https://github.com/Sambit1110/hexnote/releases/latest)** · [source](https://github.com/Sambit1110/hexnote) |
| 🟢 | **Hexflow** | Focus timer and daily planner. Plan the day in two minutes, then work in calm, timed blocks. Works offline. | Mac · Windows · Linux | **Beta, [download](https://github.com/Sambit1110/hexflow/releases/latest)** · [source](https://github.com/Sambit1110/hexflow) |
| 🟣 | **Hexvault** | Private files, everywhere. End-to-end encrypted storage for documents and photos, synced across your devices. | Mac · Windows · Linux · iOS · Android · Web | In development |

Downloads for Mac and Windows will appear on [hextrove.pages.dev](https://hextrove.pages.dev/#apps) as each app is released.

<p align="center">
  <img src=".github/assets/apps.jpg" alt="The Get the apps section: a 3D orbit of app cards with Hexflow in focus and Mac and Windows download buttons" width="100%">
</p>

## Ideas (from you)

Got an app you wish existed? Post it on the board at **[hextrove.pages.dev/#ideas](https://hextrove.pages.dev/#ideas)**.

- **Suggest** an idea in a sentence or two.
- **Vote** for the ideas you want most. The best rise to the top.
- **Take any idea** and build it yourself. Every idea comes with a starter brief and is released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/), so no permission or credit is needed.
- **Follow along** as ideas move from *Open* to *Under review* to *Hextrove is building* to *Shipped*.

<p align="center">
  <img src=".github/assets/ideas.jpg" alt="The ideas board: a form to suggest an app beside a ranked list of community ideas with vote buttons" width="100%">
</p>

## The website

This repository is the source of [hextrove.pages.dev](https://hextrove.pages.dev).

- **Black and white hero video** that reveals colour under the cursor.
- **Scroll-driven story** showing how an idea becomes an app, from sketch to code to release.
- **3D apps orbit** with one card per app, colour on the app in focus, and download buttons that match the visitor's computer.
- **Community ideas board** with posting, voting, sorting, filters and a "take this idea" panel.
- **Motion with restraint:** every animation respects the system's *reduce motion* setting.
- **Fast:** Lighthouse performance **98 on desktop and 95 on mobile**. Fonts are self-hosted, CSS is inlined, images are WebP and nothing below the fold loads early.

### Tech stack

| Area | Tools |
| --- | --- |
| Framework | [React 19](https://react.dev) and [TypeScript](https://www.typescriptlang.org) |
| Build | [Vite 8](https://vite.dev) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com) |
| Animation | [Motion](https://motion.dev) and canvas |
| Icons | [Lucide](https://lucide.dev) |
| Fonts | [Marcellus](https://fonts.google.com/specimen/Marcellus) and [Geist](https://vercel.com/font), self-hosted via [Fontsource](https://fontsource.org) |
| Hosting | [Cloudflare Pages](https://pages.cloudflare.com), deployed on every push to `main` |

## Getting started

You need [Node.js](https://nodejs.org) 20.19 or newer (the project pins Node 22).

```bash
git clone https://github.com/Sambit1110/hextrove.git
cd hextrove
npm install
npm run dev
```

Open http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Type-check and build the production site into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint the code with oxlint |

## Project structure

```text
hextrove/
├── public/
│   ├── media/            # hero video, poster and gallery photos
│   ├── _headers          # Cloudflare caching and security headers
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── Story.tsx     # header, hero, about, process and footer sections
│   │   ├── Statement.tsx # pinned "idea to app" scroll story
│   │   ├── Apps.tsx      # 3D apps orbit and download buttons
│   │   ├── Ideas.tsx     # community ideas board
│   │   ├── IdeaField.tsx # animated constellation background
│   │   ├── Glyph.tsx     # animated line drawings
│   │   ├── Motion.tsx    # shared animation building blocks
│   │   └── ui/drawer.tsx # slide-out panel
│   ├── data/
│   │   ├── site.ts       # apps, download links and page copy
│   │   └── ideas.ts      # ideas board data and storage
│   ├── App.tsx
│   └── index.css         # design tokens and global styles
└── vite.config.ts        # build config, font preloading and CSS inlining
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

### Ideas board storage

Ideas and votes are currently saved in each visitor's browser. To share them between everyone, implement the `IdeasBackend` interface in [`src/data/ideas.ts`](src/data/ideas.ts) against a database such as [Supabase](https://supabase.com) and pass it to `useIdeas`.

## Deployment

The site is hosted on **Cloudflare Pages** and deploys automatically on every push to `main`.

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Output directory | `dist` |
| Node version | `22` (from [`.node-version`](.node-version)) |

## Roadmap

- [x] Launch the Hextrove website
- [x] Community ideas board
- [x] Performance pass (Lighthouse 98 desktop, 95 mobile)
- [ ] Custom domain: hextrove.com
- [ ] Shared ideas board backed by a database
- [x] Hexnote desktop beta for Mac, Windows and Linux ([latest release](https://github.com/Sambit1110/hexnote/releases/latest))
- [x] Hexflow desktop beta for Mac, Windows and Linux ([latest release](https://github.com/Sambit1110/hexflow/releases/latest))
- [ ] Hexvault beta with end-to-end encryption
- [ ] Mobile apps for iOS and Android

## Contributing

- **Have an app idea?** Post it on the [ideas board](https://hextrove.pages.dev/#ideas).
- **Found a bug on the website?** [Open an issue](https://github.com/Sambit1110/hextrove/issues) with steps to reproduce it.

## Credits

- Hero footage and gallery photos from [Pexels](https://www.pexels.com), free to use under the [Pexels licence](https://www.pexels.com/license/) (video 34279664; photos 6203311, 4065904, 8533737, 28579172, 8092371, 8532927, 5533732).
- Fonts: [Marcellus](https://fonts.google.com/specimen/Marcellus) and [Geist](https://github.com/vercel/geist-font), both under the SIL Open Font License.
- Icons by [Lucide](https://lucide.dev) (ISC licence).
- Slide-out panel adapted from a [21st.dev](https://21st.dev) component.

## License

The website's code is released under the [MIT License](LICENSE). Photos, video, fonts and icons keep their own licences, listed under [Credits](#credits). The Hextrove name and logo are not covered by the MIT License.

Ideas posted on the Hextrove ideas board are released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) and are free for anyone to use.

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
