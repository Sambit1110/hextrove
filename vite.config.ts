import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
import { fileURLToPath, URL } from 'node:url'
import { footerHtml } from './src/links.ts'

/** Preload the two fonts the first screen uses, so text renders in its real face sooner. */
function preloadFonts(): Plugin {
  const wanted = [/marcellus-latin-400-normal.*\.woff2$/, /geist-latin-wght-normal.*\.woff2$/]
  return {
    name: 'preload-fonts',
    apply: 'build',
    transformIndexHtml(html, ctx) {
      const files = Object.keys(ctx.bundle ?? {}).filter((f) => wanted.some((r) => r.test(f)))
      return {
        html,
        tags: files.map((f) => ({
          tag: 'link',
          attrs: { rel: 'preload', href: `/${f}`, as: 'font', type: 'font/woff2', crossorigin: '' },
          injectTo: 'head-prepend' as const,
        })),
      }
    },
  }
}

/** Start connecting to the rooms while the team page's code is still downloading, so a room opens sooner. */
function preconnectRooms(): Plugin {
  let api = ''
  return {
    name: 'preconnect-rooms',
    apply: 'build',
    configResolved(config) { api = String(config.env.VITE_TEAM_API ?? '') },
    transformIndexHtml: (_, ctx) => (api && ctx.path.startsWith('/team/')
      ? [{ tag: 'link', attrs: { rel: 'preconnect', href: new URL(api).origin, crossorigin: '' }, injectTo: 'head-prepend' as const }]
      : []),
  }
}

/** Inline the (small) stylesheet into index.html so it no longer blocks the first render with an extra request. */
function inlineCss(): Plugin {
  // pages share stylesheets, so remember each one after taking it out of the bundle
  const taken = new Map<string, string>()
  return {
    name: 'inline-css',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const bundle = ctx.bundle ?? {}
        return html.replace(/<link rel="stylesheet"[^>]*href="\/(files\/[^"]+\.css)"[^>]*>/g, (tag, file: string) => {
          const asset = bundle[file]
          if (asset?.type === 'asset') {
            taken.set(file, String(asset.source))
            delete bundle[file]
          }
          const css = taken.get(file)
          return css === undefined ? tag : `<style>${css}</style>`
        })
      },
    },
  }
}

/** Pages without React get the same footer as the ones with it. */
function plainFooter(): Plugin {
  return { name: 'plain-footer', transformIndexHtml: { order: 'pre', handler: (html) => html.replace('<!-- footer -->', footerHtml) } }
}

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url))
/** The team room backend, when it runs on this computer (cd worker && npm run dev). */
const rooms = { target: 'http://localhost:8787', ws: true }

export default defineConfig({
  plugins: [plainFooter(), react(), tailwindcss(), preloadFonts(), preconnectRooms(), inlineCss()],
  resolve: { alias: { '@': at('./src') } },
  server: { proxy: { '/api': rooms, '/mcp': rooms } },
  // not "assets": some browsers saved broken copies of files at those addresses (see public/_headers)
  build: { assetsDir: 'files', rolldownOptions: { input: ['', 'team/', 'more/', 'contact/', 'about/', 'whats-new/', 'terms/', 'privacy/'].map((page) => at(`./${page}index.html`)) } },
})
