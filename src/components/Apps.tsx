import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useScroll, useTransform } from 'motion/react'
import { Apple, Globe, Smartphone, Terminal } from 'lucide-react'
import { PLATFORM_LABEL, PRODUCTS, type PlatformId, type Product } from '@/data/site'
import { cn } from '@/lib/utils'
import { GiantTitle, Reveal } from './Motion'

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

export function Apps() {
  const [os, setOs] = useState<PlatformId | null>(null)
  useEffect(() => setOs(detectOS()), [])
  return (
    <section id="apps" data-title="Apps" className="border-t border-line bg-bone pb-20">
      <div className="px-5 pt-10">
        <Reveal y={12} className="ui grid grid-cols-2 text-graphite md:grid-cols-4">
          <span className="tnum">02</span>
          <span className="hidden md:block">Apps</span>
          <span className="hidden text-right text-ash md:block">Phone, desktop, web</span>
          <span className="text-right text-ash">Free to download</span>
        </Reveal>
      </div>
      <GiantTitle text="Get the apps" className="mt-16 px-4 text-[clamp(3.2rem,12vw,12rem)] text-graphite" />
      <div className="mt-10 space-y-6 md:mt-16">
        {PRODUCTS.map((p, i) => <ProductRow key={p.id} p={p} flip={i % 2 === 1} os={os} />)}
      </div>
    </section>
  )
}

function ProductRow({ p, flip, os }: { p: Product; flip: boolean; os: PlatformId | null }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const laptopY = useTransform(scrollYProgress, [0, 1], [60, -60])
  const phoneY = useTransform(scrollYProgress, [0, 1], [120, -100])
  const available = ORDER.filter((id) => id in p.links)
  const primary = os && os in p.links ? os : available[0]

  return (
    <div ref={ref} className="group mx-auto grid max-w-7xl items-center gap-10 border-t border-line px-5 py-16 md:grid-cols-2 md:gap-16 md:py-24">
      <div className={cn('relative aspect-[5/4] overflow-hidden bg-paper', flip && 'md:order-2')}>
        <div className="absolute inset-0 grayscale transition-[filter] duration-700 group-hover:grayscale-0">
          <motion.div style={{ y: laptopY }} className="absolute left-[8%] top-[18%] w-[74%]">
            <Laptop><Screen kind={p.screen} accent={p.accent} wide /></Laptop>
          </motion.div>
          <motion.div style={{ y: phoneY }} className="absolute bottom-[6%] right-[8%] w-[24%]">
            <Phone><Screen kind={p.screen} accent={p.accent} /></Phone>
          </motion.div>
        </div>
        <span className="ui absolute left-4 top-4 text-ash">{p.name}</span>
        <span className="ui absolute right-4 top-4 hidden text-ash transition-opacity duration-500 group-hover:opacity-0 md:block">Hover for colour</span>
      </div>

      <div>
        <Reveal y={20}><p className="ui text-ash">{p.line}</p></Reveal>
        <Reveal delay={0.05}><h3 className="serif-giant mt-4 text-[clamp(3rem,7vw,6.5rem)] text-graphite">{p.name}</h3></Reveal>
        <Reveal delay={0.1}><p className="mt-5 max-w-md text-lg font-light leading-relaxed text-graphite">{p.detail}</p></Reveal>

        <Reveal delay={0.15} className="mt-8">
          <DownloadButton p={p} id={primary} primary recommended={primary === os} />
        </Reveal>
        <Reveal delay={0.2} className="mt-4">
          <p className="ui text-ash">Also on</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {available.filter((id) => id !== primary).map((id) => <DownloadButton key={id} p={p} id={id} />)}
          </div>
        </Reveal>
      </div>
    </div>
  )
}

function DownloadButton({ p, id, primary, recommended }: { p: Product; id: PlatformId; primary?: boolean; recommended?: boolean }) {
  const href = p.links[id]
  const label = id === 'web' ? 'Open in browser' : primary ? `Download for ${PLATFORM_LABEL[id]}` : PLATFORM_LABEL[id]
  const base = primary
    ? 'ui inline-flex items-center gap-3 bg-soot px-6 py-4 text-bone'
    : 'ui inline-flex items-center gap-2 border border-line px-3.5 py-2.5 text-graphite'
  if (!href) {
    return (
      <span className={cn(base, 'cursor-not-allowed opacity-60')} aria-disabled="true" title="Download link coming soon">
        <PlatformIcon id={id} className={primary ? 'size-5' : 'size-4'} />
        {label}
        <span className={cn('ml-1', primary ? 'text-bone/60' : 'text-ash')}>· Coming soon</span>
      </span>
    )
  }
  return (
    <motion.a href={href} whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} className={cn(base, primary ? 'hover:bg-graphite' : 'hover:border-graphite')}>
      <PlatformIcon id={id} className={primary ? 'size-5' : 'size-4'} />
      {label}
      {recommended && <span className="text-bone/60">· Recommended for you</span>}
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
      {wide ? (
        <>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const x = 24 + (i % 4) * 72
            const y = 34 + Math.floor(i / 4) * 80
            return (
              <g key={i}>
                <rect x={x} y={y} width="56" height="56" rx="6" fill={i === 2 ? accent : '#efeee9'} />
                <rect x={x} y={y + 62} width="40" height="4" rx="2" fill="#9a9893" />
              </g>
            )
          })}
          <path d="M290 18 a8 8 0 0 1 16 0 v6 h3 v12 h-22 v-12 h3 z" fill="#34332f" />
        </>
      ) : (
        <>
          <path d="M37 50 a8 8 0 0 1 16 0 v7 h4 v16 h-24 v-16 h4 z" fill={accent} />
          {[96, 116, 136, 156].map((y) => <rect key={y} x="12" y={y} width="66" height="12" rx="3" fill="#efeee9" />)}
        </>
      )}
    </svg>
  )
}
