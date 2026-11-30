# Hextrove

Website for Hextrove, makers of apps for phone, desktop and the web.

**Live site:** https://hextrove.pages.dev

Hosted on Cloudflare Pages. Every push to `main` deploys automatically.

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Build

```bash
npm run build
```

The static site is written to `dist/`.

## Where things live

| What | File |
| --- | --- |
| Apps and download links | `src/data/site.ts` |
| Ideas board data and storage | `src/data/ideas.ts` |
| Page sections | `src/components/` |
| Hero video and poster | `public/media/` |

### Download links

Each app in `src/data/site.ts` has a `links` object. Leave a platform's link as `''` to show "Coming soon", or paste the store or download URL to make the button live.

### Ideas board

Ideas and votes are currently stored in each visitor's browser. To share them between all visitors, implement the `IdeasBackend` interface in `src/data/ideas.ts` against a database (for example Supabase) and pass it to `useIdeas`.

## Credits

Hero footage and app gallery photos from [Pexels](https://www.pexels.com), free to use under the Pexels licence (video 34279664; photos 6203311, 4065904, 8533737, 28579172, 8092371, 8532927, 5533732).
