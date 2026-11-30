import type { CSSProperties } from 'react'
import { motion } from 'motion/react'
import type { Glyph as G } from '@/data/site'
import { cn } from '@/lib/utils'

/**
 * Technical line drawings for each discipline. They draw themselves when scrolled into view,
 * then keep moving: code retypes, signals travel the network, server lights blink, ink flows.
 */
export function Glyph({ kind, className, animate = true, live = true, label }: { kind: G; className?: string; animate?: boolean; live?: boolean; label?: string }) {
  const draw = animate
    ? {
        initial: { pathLength: 0 },
        whileInView: { pathLength: 1 },
        viewport: { once: true, margin: '-12% 0px' },
        transition: { duration: 2, ease: [0.4, 0, 0.2, 1] as const },
      }
    : {}
  const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  // ambient motion begins once the draw-in has finished
  const base = animate ? 2.1 : 0
  const at = (d = 0): CSSProperties => ({ animationDelay: `${base + d}s` })
  const on = (c: string) => (live ? c : undefined)
  const strong = { stroke: '#1d1c1a', strokeWidth: 2.4 }

  return (
    <svg viewBox="0 0 240 240" className={cn('block overflow-visible', live && 'g-live', className)} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <g {...s}>
        {kind === 'browser' && (
          <>
            <motion.path {...draw} d="M30 50 H210 V190 H30 Z" />
            <motion.path {...draw} d="M30 70 H210" />
            {[44, 56, 68].map((x, i) => (
              <g key={x} className={on('g-pulse')} style={at(i * 0.25)}><motion.circle {...draw} cx={x} cy="60" r="3" /></g>
            ))}
            {([[48, 120, 92], [60, 150, 106], [60, 132, 120], [72, 170, 134], [72, 118, 148], [60, 140, 162], [48, 96, 176]] as const).map(([x1, x2, y], i) => (
              <g key={y} className={on('g-type')} style={at(i * 0.32)}><motion.path {...draw} d={`M${x1} ${y} H${x2}`} /></g>
            ))}
            {live && <path className="g-blink" style={at()} d="M102 170 V182" strokeWidth="1.6" />}
            <g className={on('g-pulse')} style={at(0.8)}><motion.path {...draw} d="M164 92 H192 V128 H164 Z" /></g>
          </>
        )}

        {kind === 'phone' && (
          <>
            <motion.path {...draw} d="M86 26 H154 Q168 26 168 40 V200 Q168 214 154 214 H86 Q72 214 72 200 V40 Q72 26 86 26 Z" />
            <motion.path {...draw} d="M108 36 H132" />
            <defs><clipPath id="phone-screen"><rect x="80" y="52" width="80" height="132" /></clipPath></defs>
            <g clipPath="url(#phone-screen)">
              <g className={on('g-scroll')} style={at()}>
                <motion.path {...draw} d="M84 58 H156 V100 H84 Z" />
                <motion.path {...draw} d="M84 114 H156 M84 132 H140 M84 150 H156 M84 168 H128 M84 186 H150 M84 204 H136" />
              </g>
            </g>
            <g className={on('g-pulse')} style={at(0.4)}><motion.circle {...draw} cx="120" cy="198" r="6" /></g>
          </>
        )}

        {kind === 'network' && (() => {
          const L1 = [[50, 70], [50, 120], [50, 170]]
          const L2 = [[120, 50], [120, 95], [120, 145], [120, 190]]
          const L3 = [[190, 95], [190, 145]]
          const e1: [number, number][] = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [1, 3], [2, 1], [2, 2], [2, 3]]
          const e2: [number, number][] = [[0, 0], [1, 0], [1, 1], [2, 0], [2, 1], [3, 1]]
          const edges = [
            ...e1.map(([a, b]) => `M${L1[a][0] + 7} ${L1[a][1]} L${L2[b][0] - 7} ${L2[b][1]}`),
            ...e2.map(([a, b]) => `M${L2[a][0] + 7} ${L2[a][1]} L${L3[b][0] - 7} ${L3[b][1]}`),
          ]
          return (
            <>
              {edges.map((d) => <motion.path key={d} {...draw} d={d} />)}
              {live && edges.map((d, i) => (
                <path key={`f${d}`} d={d} pathLength={1} className="g-flow" style={{ ...strong, ...at((i * 0.37) % 1.8) }} />
              ))}
              {[...L1, ...L2, ...L3].map(([x, y], i) => (
                <g key={i} className={on('g-pulse')} style={at((i * 0.31) % 2.4)}>
                  <motion.circle {...draw} cx={x} cy={y} r="7" fill="var(--color-bone)" />
                </g>
              ))}
            </>
          )
        })()}

        {kind === 'plug' && (
          <>
            <g className={on('g-plug-l')} style={at()}>
              <motion.path {...draw} d="M86 92 H112 Q120 92 120 100 V140 Q120 148 112 148 H86 Z" />
              <motion.path {...draw} d="M120 106 H134 M120 134 H134" />
              <motion.path {...draw} d="M86 120 H40 C 20 120, 20 60, 60 60 H100" />
              {live && <path d="M100 60 H60 C 20 60, 20 120, 40 120 H86" pathLength={1} className="g-flow" style={{ ...strong, ...at(0.6) }} />}
            </g>
            <g className={on('g-plug-r')} style={at()}>
              <motion.path {...draw} d="M154 92 H140 Q134 92 134 100 V140 Q134 148 140 148 H154 Z" />
              <motion.path {...draw} d="M154 120 H200 C 220 120, 220 180, 180 180 H140" />
              {live && <path d="M154 120 H200 C 220 120, 220 180, 180 180 H140" pathLength={1} className="g-flow" style={{ ...strong, ...at(1.2) }} />}
            </g>
          </>
        )}

        {kind === 'server' && (
          <>
            {[60, 104, 148].map((y, r) => (
              <g key={y}>
                <motion.path {...draw} d={`M50 ${y} H190 V${y + 34} H50 Z`} />
                <motion.circle {...draw} cx="66" cy={y + 17} r="3" />
                <motion.circle {...draw} cx="78" cy={y + 17} r="3" />
                {live && <circle className="g-led" style={at(r * 0.45)} cx="66" cy={y + 17} r="2" fill="currentColor" stroke="none" />}
                {live && <circle className="g-led" style={at(r * 0.45 + 0.8)} cx="78" cy={y + 17} r="2" fill="currentColor" stroke="none" />}
                <g className={on('g-type')} style={at(r * 0.6)}><motion.path {...draw} d={`M130 ${y + 12} H176`} /></g>
                <g className={on('g-type')} style={at(r * 0.6 + 0.3)}><motion.path {...draw} d={`M130 ${y + 22} H164`} /></g>
              </g>
            ))}
            <g className={on('g-float')} style={at()}>
              <motion.path {...draw} d="M84 48 C 84 30, 106 22, 118 32 C 126 16, 156 18, 158 40" />
            </g>
            {live && <path d="M120 48 V60" pathLength={1} className="g-flow" style={{ ...strong, ...at(0.5) }} />}
          </>
        )}

        {kind === 'pen' && (
          <>
            <g className={on('g-bob')} style={at()}>
              <motion.path {...draw} d="M120 30 L160 110 L120 210 L80 110 Z" />
              <motion.path {...draw} d="M120 30 V140" />
              <motion.circle {...draw} cx="120" cy="150" r="10" />
            </g>
            <motion.path {...draw} d="M30 200 C 70 170, 90 220, 120 210 C 150 200, 170 170, 210 190" />
            {live && <path d="M30 200 C 70 170, 90 220, 120 210 C 150 200, 170 170, 210 190" pathLength={1} className="g-ink" style={{ ...strong, ...at() }} />}
          </>
        )}
      </g>
    </svg>
  )
}
