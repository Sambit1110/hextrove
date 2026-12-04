import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useInView, useMotionValueEvent, useScroll, useTransform } from 'motion/react'
import { Apple, Globe, Smartphone, Terminal } from 'lucide-react'
import { PLATFORM_LABEL, PRODUCTS, isStoreLink, type PlatformId, type Product } from '@/data/site'
import { cn } from '@/lib/utils'
import { Drawer } from './ui/drawer'
import { WindowsHelp, announceWindowsDownload } from './WindowsHelp'

function detectOS(): PlatformId | null {
  if (typeof navigator === 'undefined') return null
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  if (/Mac/i.test(ua)) return 'mac'
  if (/Win/i.test(ua)) return 'windows'
  if (/Linux/i.test(ua)) return 'linux'
  return null
}

const ORDER: PlatformId[] = ['ios', 'android', 'mac', 'windows', 'linux', 'web']

function PlatformIcon({ id, className = 'size-4' }: { id: PlatformId; className?: string }) {
  if (id === 'ios' || id === 'mac') return <Apple className={className} aria-hidden />
  if (id === 'android') return <Smartphone className={className} aria-hidden />
  if (id === 'linux') return <Terminal className={className} aria-hidden />
  if (id === 'web') return <Globe className={className} aria-hidden />
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden fill="currentColor">
      <rect x="1" y="1" width="6.5" height="6.5" /><rect x="8.5" y="1" width="6.5" height="6.5" /><rect x="1" y="8.5" width="6.5" height="6.5" /><rect x="8.5" y="8.5" width="6.5" height="6.5" />
    </svg>
  )
}

/* ---------- orbit content: one card per app, photos only as atmosphere ---------- */

/** Decorative photos that drift around the apps at other depths and heights. Not clickable, not labelled. */
const AMBIENT: { src: string; angle: number; depth: number; y: number; size: number; rz: number }[] = [
  { src: '/media/apps/p8092371.webp', angle: 52, depth: 0.62, y: -210, size: 0.62, rz: -7 },
  { src: '/media/apps/p4065904.webp', angle: 88, depth: 1.18, y: 170, size: 0.55, rz: 6 },
  { src: '/media/apps/p6203311.webp', angle: 168, depth: 0.7, y: -150, size: 0.6, rz: 4 },
  { src: '/media/apps/p28579172.webp', angle: 205, depth: 1.12, y: 200, size: 0.52, rz: -5 },
  { src: '/media/apps/p8532927.webp', angle: 292, depth: 0.66, y: -190, size: 0.58, rz: 8 },
  { src: '/media/apps/p5533732.webp', angle: 328, depth: 1.15, y: 160, size: 0.54, rz: -6 },
  { src: '/media/apps/p8533737.webp', angle: 128, depth: 0.9, y: 260, size: 0.46, rz: 3 },
]

/** Scroll progress at which each app is held at the front. */
const STOPS = [0.14, 0.5, 0.86]

function useStageSize() {
  const [w, setW] = useState(1200)
  useEffect(() => {
    const on = () => setW(window.innerWidth)
    on()
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  const mobile = w < 1024
  return {
    mobile,
    radius: mobile ? Math.max(150, w * 0.42) : Math.min(380, w * 0.24),
    card: mobile ? Math.min(230, w * 0.56) : Math.min(330, w * 0.22),
  }
}

export function Apps() {
  const [os, setOs] = useState<PlatformId | null>(null)
  const [open, setOpen] = useState<Product | null>(null)
  useEffect(() => setOs(detectOS()), [])
  return (
    <section id="apps" data-title="Apps" className="relative border-t border-line bg-bone">
      <AppsOrbit os={os} onOpen={(p) => setOpen(p)} />
      <AppDrawer product={open} os={os} onClose={() => setOpen(null)} />
      <WindowsHelp />
    </section>
  )
}

function AppsOrbit({ os, onOpen }: { os: PlatformId | null; onOpen: (p: Product) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const { mobile, radius, card } = useStageSize()
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const N = PRODUCTS.length
  const step = 360 / N
  // hold each app at the front, then turn to the next
  const spin = useTransform(p, [0, STOPS[0], 0.32, STOPS[1], 0.68, STOPS[2], 1], [0, 0, -step, -step, -2 * step, -2 * step, -2 * step])
  const tilt = useTransform(p, [0, 0.5, 1], [-10, -4, -10])
  const drift = useTransform(p, [0, 1], [40, -40])
  const bar = useTransform(p, [0.04, 0.96], [0, 1])
  const [active, setActive] = useState(0)
  // photos start downloading only when the section is about a screen and a half away
  const near = useInView(ref, { once: true, margin: '150% 0px 150% 0px' })

  useMotionValueEvent(spin, 'change', (s) => {
    const idx = Math.min(N - 1, Math.max(0, Math.round(-s / step)))
    setActive((c) => (c === idx ? c : idx))
  })

  const jump = (i: number) => {
    const el = ref.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: top + (el.offsetHeight - window.innerHeight) * STOPS[i], behavior: 'smooth' })
  }

  const app = PRODUCTS[active]
  const available = ORDER.filter((id) => id in app.links)
  const cardH = card * 0.8

  return (
    <div ref={ref} className="relative h-[420vh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="px-5 pt-20">
          <div className="ui grid grid-cols-2 text-graphite md:grid-cols-4">
            <span className="tnum">02</span>
            <span className="hidden md:block">Apps</span>
            <span className="hidden text-right text-ash md:block">Phone, desktop, web</span>
            <span className="text-right text-ash">Free to download</span>
          </div>
        </div>

        <div className="mx-auto grid h-[calc(100%-9rem)] max-w-7xl grid-rows-[auto_1fr_auto] px-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:grid-rows-1 lg:items-center lg:gap-10">
          {/* --- left: section title + the app in focus --- */}
          <div className="relative z-10 pt-6 lg:pt-0">
            <h2 className="serif-giant text-[clamp(2.4rem,5vw,4.8rem)] text-graphite">Get the apps</h2>
            <div className="mt-3 h-px w-full max-w-sm bg-line">
              <motion.span className="block h-px origin-left bg-graphite" style={{ scaleX: bar }} />
            </div>
            <div className="mt-4 flex gap-5" role="tablist" aria-label="Apps">
              {PRODUCTS.map((x, i) => (
                <button key={x.id} type="button" role="tab" aria-selected={i === active} onClick={() => jump(i)}
                  className={cn('ui relative pb-1 transition-colors', i === active ? 'text-graphite' : 'text-ash hover:text-graphite')}>
                  <span className="tnum">0{i + 1}</span> {x.name}
                  {i === active && <motion.span layoutId="app-tab" className="absolute inset-x-0 -bottom-px h-px bg-graphite" />}
                </button>
              ))}
            </div>

            <div className={cn('relative', mobile ? 'hidden' : 'mt-14 block')}>
              <AnimatePresence mode="wait">
                <motion.div key={app.id}
                  initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}>
                  <p className="ui text-ash">{app.line}</p>
                  <p className="serif-giant mt-3 flex items-start gap-3 text-[clamp(3rem,6vw,5.6rem)] text-graphite">{app.name}{app.beta && <BetaTag />}</p>
                  <p className="mt-4 max-w-md text-lg font-light leading-relaxed text-graphite">{app.detail}</p>
                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <DesktopDownloads p={app} os={os} />
                    <button type="button" onClick={() => onOpen(app)} className="ui border-b border-graphite pb-0.5 text-graphite hover:border-transparent">All platforms</button>
                  </div>
                  {app.beta && <FirstLaunch p={app} />}
                  <div className="mt-6 flex items-center gap-3 text-ash">
                    {available.map((id) => <PlatformIcon key={id} id={id} className="size-4" />)}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* --- right: the 3D orbit --- */}
          <div className="relative min-h-0 overflow-hidden lg:overflow-visible" style={{ perspective: '1600px' }}>
            <motion.div className="absolute left-1/2 top-1/2" style={{ rotateX: tilt, rotateY: spin, y: drift, transformStyle: 'preserve-3d' }}>
              {AMBIENT.map((a, i) => {
                const w = card * a.size * (mobile ? 0.85 : 1)
                const h = w * 1.4
                return (
                  <div key={i} aria-hidden className="pointer-events-none absolute"
                    style={{
                      width: w, height: h, left: -w / 2, top: -h / 2,
                      transform: `rotateY(${a.angle}deg) translateZ(${radius * a.depth}px) translateY(${a.y * (mobile ? 0.38 : 1)}px) rotateZ(${a.rz}deg)`,
                      backfaceVisibility: 'hidden',
                    }}>
                    {near && <img src={a.src} alt="" decoding="async" fetchPriority="low" className="size-full object-cover opacity-90 shadow-[0_24px_50px_-30px_rgba(21,20,19,.4)] grayscale" />}
                  </div>
                )
              })}
              {PRODUCTS.map((x, i) => (
                <div key={x.id} className="absolute"
                  style={{
                    width: card, height: cardH, left: -card / 2, top: -cardH / 2,
                    transform: `rotateY(${i * step}deg) translateZ(${radius}px)`,
                    backfaceVisibility: 'hidden',
                  }}>
                  {/* The button is a fixed hit area; only the inner card lifts on hover.
                      Lifting the button itself moved its edge out from under the cursor and made it flicker. */}
                  <button type="button" onClick={() => onOpen(x)} aria-label={`Open ${x.name}`}
                    className="group/card relative block size-full text-left">
                    <span aria-hidden
                      className={cn('absolute inset-0 block transform-gpu overflow-hidden bg-paper shadow-[0_40px_80px_-40px_rgba(21,20,19,.5)] transition-[transform,filter] duration-700 ease-out will-change-transform group-hover/card:-translate-y-2',
                        i === active ? 'grayscale-0' : 'grayscale')}>
                      <span className="absolute left-[7%] top-[14%] block w-[70%]"><Laptop><Screen kind={x.screen} accent={x.accent} wide /></Laptop></span>
                      <span className="absolute bottom-[7%] right-[7%] block w-[23%]"><Phone><Screen kind={x.screen} accent={x.accent} /></Phone></span>
                      <span className="ui absolute left-3 top-3 text-ash">{x.name}</span>
                      <span className="ui absolute right-3 top-3 text-ash tnum">0{i + 1}</span>
                    </span>
                  </button>
                </div>
              ))}
            </motion.div>
          </div>

          {/* --- mobile: app in focus below the orbit --- */}
          {mobile && (
            <div className="relative z-10 pb-6 text-center">
              <AnimatePresence mode="wait">
                <motion.div key={app.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }}>
                  <p className="serif-giant inline-flex items-start gap-2 text-4xl text-graphite">{app.name}{app.beta && <BetaTag />}</p>
                  <p className="ui mt-1 text-ash">{app.line}</p>
                  <div className="mt-4 flex flex-col items-center gap-3">
                    <DesktopDownloads p={app} os={os} center />
                    <button type="button" onClick={() => onOpen(app)} className="ui border-b border-graphite pb-0.5 text-graphite">All platforms</button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ---------- app detail panel (21st.dev drawer) ---------- */

function AppDrawer({ product, os, onClose }: { product: Product | null; os: PlatformId | null; onClose: () => void }) {
  const last = useRef<Product | null>(null)
  if (product) last.current = product
  const p = product ?? last.current
  const available = p ? ORDER.filter((id) => id in p.links) : []
  return (
    <Drawer open={Boolean(product)} onOpenChange={(o) => { if (!o) onClose() }} title={p?.name ?? 'App'} description={p?.line} width={520} closeLabel="Close">
      {p && (
        <div className="space-y-8 py-4">
          <div className="aspect-[5/4] overflow-hidden bg-paper">
            <div className="relative size-full">
              <div className="absolute left-[8%] top-[16%] w-[72%]"><Laptop><Screen kind={p.screen} accent={p.accent} wide /></Laptop></div>
              <div className="absolute bottom-[8%] right-[8%] w-[24%]"><Phone><Screen kind={p.screen} accent={p.accent} /></Phone></div>
            </div>
          </div>
          <p className="text-lg font-light leading-relaxed text-graphite">{p.detail}</p>
          <div>
            <DesktopDownloads p={p} os={os} />
            {p.beta && <FirstLaunch p={p} />}
            <p className="ui mt-6 text-ash">Also on</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {available.filter((id) => !DESKTOP.includes(id)).map((id) => <DownloadButton key={id} p={p} id={id} />)}
            </div>
          </div>
        </div>
      )}
    </Drawer>
  )
}

const DESKTOP: PlatformId[] = ['mac', 'windows']

function BetaTag() {
  return <span className="ui mt-[0.4em] rounded-full border border-graphite/30 px-2 py-0.5 text-[10px] tracking-[0.14em] text-ash">Beta</span>
}

/** Beta builds aren't code-signed yet, so each OS asks once. Tell people before they hit it. */
function FirstLaunch({ p }: { p: Product }) {
  // A Store install is signed by Microsoft, so there's no SmartScreen step to explain
  const fromStore = isStoreLink(p.links.windows)
  // Windows visitors see the steps straight away: SmartScreen is where most of them give up
  const windows = !fromStore && typeof navigator !== 'undefined' && /Win/i.test(navigator.userAgent)
  return (
    <details open={windows} className="group mt-5 max-w-md text-sm text-ash">
      <summary className="ui cursor-pointer list-none text-ash hover:text-graphite">
        <span className="border-b border-ash/40 pb-0.5 group-open:border-transparent">First time opening it?</span>
      </summary>
      <ul className="mt-3 space-y-1.5 font-light leading-relaxed">
        <li><span className="text-graphite">Mac:</span> if it says Apple could not verify it, open System Settings → Privacy &amp; Security → Open Anyway. Once.</li>
        {!fromStore && <li><span className="text-graphite">Windows:</span> if it says Windows protected your PC, click More info → Run anyway. Once.</li>}
      </ul>
    </details>
  )
}

/** Mac and Windows download buttons side by side; the visitor's own OS gets the solid style. */
function DesktopDownloads({ p, os, center }: { p: Product; os: PlatformId | null; center?: boolean }) {
  const lead: PlatformId = os === 'windows' ? 'windows' : 'mac'
  const order = lead === 'mac' ? DESKTOP : (['windows', 'mac'] as PlatformId[])
  return (
    <div className={cn('flex flex-wrap gap-2.5', center && 'justify-center')}>
      {order.map((id) => <DownloadButton key={id} p={p} id={id} variant={id === lead ? 'solid' : 'outline'} recommended={id === os} />)}
    </div>
  )
}

function platformName(id: PlatformId) {
  return id === 'mac' ? 'Mac' : PLATFORM_LABEL[id]
}

function DownloadButton({ p, id, variant = 'chip', recommended }: { p: Product; id: PlatformId; variant?: 'solid' | 'outline' | 'chip'; recommended?: boolean }) {
  const href = p.links[id]
  const big = variant !== 'chip'
  const label = id === 'web' ? 'Open in browser' : big ? `Download for ${platformName(id)}` : PLATFORM_LABEL[id]
  const base = cn(
    'ui inline-flex items-center rounded-full transition-colors',
    variant === 'solid' && 'h-12 gap-3 bg-soot pl-4 pr-2.5 text-bone',
    variant === 'outline' && 'h-12 gap-3 border border-graphite/40 pl-4 pr-2.5 text-graphite',
    variant === 'chip' && 'gap-2 border border-line px-3.5 py-2 text-graphite',
  )
  const badge = (text: string) => (
    <span className={cn('rounded-full px-2.5 py-1 text-[9.5px] tracking-[0.12em]',
      variant === 'solid' ? 'bg-bone/15 text-bone/80' : 'bg-graphite/[0.07] text-ash')}>{text}</span>
  )
  const icon = <PlatformIcon id={id} className={big ? 'size-[18px]' : 'size-4'} />
  if (!href) {
    return (
      <span className={cn(base, 'cursor-default')} aria-disabled="true" title={`${platformName(id)} download coming soon`}>
        {icon}{label}{big ? badge('Soon') : <span className="text-ash">· Soon</span>}
      </span>
    )
  }
  const store = isStoreLink(href)
  return (
    <motion.a href={href} whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}
      {...(store ? { target: '_blank', rel: 'noopener' } : {})}
      onClick={id === 'windows' && !store ? () => announceWindowsDownload(p.name) : undefined}
      className={cn(base, variant === 'solid' ? 'hover:bg-graphite' : 'hover:border-graphite')}>
      {icon}{label}{store && big ? badge('Microsoft Store') : recommended && big && badge('For you')}
      {store && !big && <span className="text-ash">· Store</span>}
    </motion.a>
  )
}

/* ---------- device frames ---------- */

function Laptop({ children }: { children: ReactNode }) {
  return (
    <div>
      <div className="rounded-t-[10px] border border-graphite/70 bg-soot p-[2.2%]">
        <div className="aspect-[16/10] overflow-hidden bg-paper">{children}</div>
      </div>
      <div className="mx-[-6%] h-3 rounded-b-[10px] border border-t-0 border-graphite/50 bg-[#d9d7d1]" />
    </div>
  )
}

function Phone({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[18%/9%] border border-graphite/70 bg-soot p-[5%] shadow-[0_30px_50px_-30px_rgba(0,0,0,.5)]">
      <div className="aspect-[9/19] overflow-hidden rounded-[14%/6.5%] bg-paper">{children}</div>
    </div>
  )
}

/* ---------- app screens (drawn, so they stay crisp) ---------- */

function Screen({ kind, accent, wide }: { kind: Product['screen']; accent: string; wide?: boolean }) {
  if (kind === 'notes') {
    return (
      <svg viewBox={wide ? '0 0 320 200' : '0 0 90 190'} className="size-full" aria-hidden>
        {wide ? (
          <>
            <rect width="70" height="200" fill="#efeee9" />
            {[24, 40, 56, 72, 88].map((y, i) => <rect key={y} x="12" y={y} width={i === 1 ? 46 : 38} height="5" rx="2" fill={i === 1 ? accent : '#c8c6c0'} />)}
            {[[150, 60], [220, 50], [260, 120], [180, 140], [120, 120]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 0 ? 9 : 6} fill={i === 0 ? accent : '#34332f'} />)}
            <path d="M150 60 L220 50 M150 60 L180 140 M150 60 L120 120 M220 50 L260 120 M180 140 L260 120" stroke="#9a9893" strokeWidth="1" />
            <rect x="86" y="18" width="90" height="7" rx="3" fill="#34332f" />
          </>
        ) : (
          <>
            <rect x="10" y="20" width="50" height="6" rx="3" fill="#34332f" />
            {[40, 70, 100, 130].map((y, i) => (
              <g key={y}>
                <rect x="10" y={y} width="70" height="22" rx="4" fill={i === 0 ? accent : '#efeee9'} opacity={i === 0 ? 0.9 : 1} />
                <rect x="16" y={y + 7} width="40" height="3" rx="1.5" fill="#34332f" opacity=".7" />
              </g>
            ))}
          </>
        )}
      </svg>
    )
  }
  if (kind === 'focus') {
    return (
      <svg viewBox={wide ? '0 0 320 200' : '0 0 90 190'} className="size-full" aria-hidden>
        {wide ? (
          <>
            <circle cx="110" cy="100" r="54" fill="none" stroke="#dedcd6" strokeWidth="10" />
            <circle cx="110" cy="100" r="54" fill="none" stroke={accent} strokeWidth="10" strokeDasharray="339" strokeDashoffset="110" transform="rotate(-90 110 100)" strokeLinecap="round" />
            <text x="110" y="107" textAnchor="middle" fill="#34332f" style={{ font: '400 22px var(--font-display)' }}>18:42</text>
            {[50, 78, 106, 134].map((y, i) => <rect key={y} x="200" y={y} width={i === 0 ? 90 : 76 - i * 8} height="16" rx="3" fill={i === 0 ? accent : '#efeee9'} />)}
          </>
        ) : (
          <>
            <circle cx="45" cy="70" r="28" fill="none" stroke="#dedcd6" strokeWidth="6" />
            <circle cx="45" cy="70" r="28" fill="none" stroke={accent} strokeWidth="6" strokeDasharray="176" strokeDashoffset="60" transform="rotate(-90 45 70)" strokeLinecap="round" />
            <text x="45" y="74" textAnchor="middle" fill="#34332f" style={{ font: '400 11px var(--font-display)' }}>18:42</text>
            {[120, 138, 156].map((y, i) => <rect key={y} x="12" y={y} width="66" height="12" rx="3" fill={i === 0 ? accent : '#efeee9'} />)}
          </>
        )}
      </svg>
    )
  }
  return (
    <svg viewBox={wide ? '0 0 320 200' : '0 0 90 190'} className="size-full" aria-hidden>
      {/* Hexdrop: a file dropped into the dashed area, and the actions it suggests */}
      {wide ? (
        <>
          <rect x="20" y="24" width="130" height="152" rx="8" fill="none" stroke="#9a9893" strokeWidth="1.5" strokeDasharray="5 4" />
          <path d="M70 72 h22 l12 12 v34 h-34 z" fill="#efeee9" stroke="#34332f" strokeWidth="1.2" />
          <path d="M92 72 v12 h12" fill="none" stroke="#34332f" strokeWidth="1.2" />
          <rect x="66" y="132" width="42" height="5" rx="2.5" fill="#9a9893" />
          {[34, 70, 106, 142].map((y, i) => (
            <g key={y}>
              <rect x="168" y={y} width="132" height="26" rx="4" fill={i === 0 ? accent : '#efeee9'} />
              <rect x="178" y={y + 10} width={i === 0 ? 70 : 54 - i * 4} height="5" rx="2.5" fill="#34332f" opacity={i === 0 ? 0.85 : 0.55} />
            </g>
          ))}
        </>
      ) : (
        <>
          <rect x="12" y="24" width="66" height="70" rx="6" fill="none" stroke="#9a9893" strokeWidth="1.2" strokeDasharray="4 3" />
          <path d="M36 42 h12 l7 7 v22 h-19 z" fill="#efeee9" stroke="#34332f" strokeWidth="1" />
          {[108, 128, 148, 168].map((y, i) => <rect key={y} x="12" y={y} width="66" height="14" rx="3" fill={i === 0 ? accent : '#efeee9'} />)}
        </>
      )}
    </svg>
  )
}
