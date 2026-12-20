/**
 * The light in the room at any hour. The scene is stored as separate pictures, one per light;
 * adding them up in these amounts gives dusk, 3 am or sunrise from the same files.
 */
export interface Light {
  sky: [number, number, number]
  horizon: [number, number, number]
  sun: number
  /** Three sets of windows across the city, which go dark at different times. */
  city: [number, number, number]
  lamp: number
}

const lin = (hex: string, k: number) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2 * k) as [number, number, number]

const KEYS: [hour: number, Light][] = [
  [3, { sky: lin('#121a30', 0.34), horizon: lin('#2a3050', 0.1), sun: 0, city: [0.35, 0.9, 0.5], lamp: 0.95 }],
  [4.8, { sky: lin('#1a2445', 0.42), horizon: lin('#4d4266', 0.2), sun: 0, city: [0.3, 0.8, 0.5], lamp: 0.9 }],
  [5.7, { sky: lin('#4a5c92', 0.7), horizon: lin('#d97a7a', 0.65), sun: 0, city: [0.45, 0.8, 0.6], lamp: 0.75 }],
  [6.5, { sky: lin('#5a6fa8', 0.5), horizon: lin('#ff7f48', 1.15), sun: 0.2, city: [0.5, 0.5, 0.3], lamp: 0.4 }],
  [7.4, { sky: lin('#7890c0', 0.55), horizon: lin('#ff9450', 1.3), sun: 0.62, city: [0.15, 0.15, 0.1], lamp: 0.05 }],
  [9, { sky: lin('#93b2da', 0.85), horizon: lin('#ffc793', 1), sun: 0.6, city: [0, 0.05, 0.05], lamp: 0 }],
  [12, { sky: lin('#b0cbe6', 1.15), horizon: lin('#eef0ee', 0.6), sun: 0, city: [0, 0, 0], lamp: 0 }],
  [16.5, { sky: lin('#a8bcd8', 1), horizon: lin('#ffd09a', 1), sun: 0, city: [0, 0.1, 0.1], lamp: 0 }],
  [18, { sky: lin('#8990ba', 0.95), horizon: lin('#ff9a5e', 1.55), sun: 0, city: [0.5, 0.35, 0.5], lamp: 0.3 }],
  [19.1, { sky: lin('#565a8c', 0.75), horizon: lin('#e2714c', 0.95), sun: 0, city: [1, 0.8, 1], lamp: 0.8 }],
  [20.4, { sky: lin('#2a3260', 0.5), horizon: lin('#6b4560', 0.38), sun: 0, city: [1.5, 1.3, 1.3], lamp: 1 }],
  [23, { sky: lin('#1a2342', 0.42), horizon: lin('#3d3a5a', 0.16), sun: 0, city: [1.6, 1.5, 1.1], lamp: 1 }],
]

export function lightAt(hour: number): Light {
  const h = ((hour % 24) + 24) % 24
  const next = KEYS.findIndex(([at]) => at > h)
  const b = KEYS[next === -1 ? 0 : next]
  const a = KEYS[(next === -1 ? KEYS.length : next || KEYS.length) - 1]
  const from = a[0]
  const gap = (b[0] - from + 24) % 24
  return mix(a[1], b[1], ((h - from + 24) % 24) / gap)
}

const l3 = (a: [number, number, number], b: [number, number, number], t: number) => a.map((v, i) => v + (b[i] - v) * t) as [number, number, number]
export const mix = (a: Light, b: Light, t: number): Light => ({
  sky: l3(a.sky, b.sky, t), horizon: l3(a.horizon, b.horizon, t), sun: a.sun + (b.sun - a.sun) * t,
  city: l3(a.city, b.city, t), lamp: a.lamp + (b.lamp - a.lamp) * t,
})
