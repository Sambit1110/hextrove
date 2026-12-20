import type { Room } from '../../worker/src/model'

/** What's on the two laptops that face us. Small on the page, so shapes rather than words. */
const W = 512
const H = 320

export function makeScreen() {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  return c
}

const bar = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, r = 2) => {
  g.fillStyle = fill
  g.beginPath()
  g.roundRect(x, y, Math.max(0, w), h, r)
  g.fill()
}
const rand = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) }

const CODE = ['#7fd0c3', '#b9a3e8', '#e8b04a', '#9db4d0', '#dcdad4', '#e98a6a']

/** An agent at work: code scrolls up as it's written, and the last line is still being typed. */
export function drawCode(c: HTMLCanvasElement, seconds: number) {
  const g = c.getContext('2d')!
  bar(g, 0, 0, W, H, '#121922', 0)
  bar(g, 0, 0, 92, H, '#0d131a', 0)
  bar(g, 0, 0, W, 18, '#1a222d', 0)
  for (let i = 0; i < 13; i++) bar(g, 10 + (i % 4 ? 7 : 0), 32 + i * 17, 30 + rand(i + 3) * 34, 5, i === 4 ? '#dcdad4' : '#526071')
  const written = seconds * 1.15
  const top = Math.floor(written)
  for (let row = 0; row < 18; row++) {
    const n = top - 17 + row
    const y = 28 + row * 15.5
    bar(g, 101, y, 7, 4, '#34404e')
    if (n < 0 || rand(n * 3.7) < 0.12) continue
    const part = row === 17 ? written - top : 1
    let x = 120 + Math.floor(rand(Math.floor(n / 3)) * 4) * 13
    const words = 1 + Math.floor(rand(n + 0.5) * 5)
    for (let j = 0; j < words; j++) {
      if (j / words > part) break
      const w = 12 + rand(n * 7 + j) * 54
      if (x + w > W - 16) break
      bar(g, x, y, w, 5, CODE[Math.floor(rand(n * 13 + j) * CODE.length)])
      x += w + 6
    }
    if (row === 17 && seconds % 1 < 0.6) bar(g, x, y - 2, 5, 9, '#ecebe7', 1)
  }
}

const STATUS = { todo: '#6f6d68', working: '#7fd0c3', stuck: '#e8b04a', done: '#4a5f5b' } as const

/** The team's real board, drawn small. */
export function drawBoard(c: HTMLCanvasElement, room: Room, now: number) {
  const g = c.getContext('2d')!
  bar(g, 0, 0, W, H, '#171615', 0)
  bar(g, 14, 12, 92, 9, '#ecebe7')
  const sky = g.createLinearGradient(14, 0, W - 14, 0)
  ;['#aec4cd', '#b0c3c9', '#dba468', '#75475a', '#222440', '#141a2c', '#171c30', '#5b3f57', '#e0a868', '#b9c8cc'].forEach((s, i, all) => sky.addColorStop(i / (all.length - 1), s))
  bar(g, 14, 32, W - 28, 30, '#000', 5)
  g.fillStyle = sky
  g.beginPath()
  g.roundRect(14, 32, W - 28, 30, 5)
  g.fill()
  const at = 14 + (W - 28) * ((now - room.startsAt) / (room.endsAt - room.startsAt))
  bar(g, at - 1.5, 28, 3, 38, '#fff', 1)
  room.members.forEach((m, i) => {
    const y = 80 + i * 58
    bar(g, 14, y + 6, 44, 7, '#dedcd6')
    if (m.agent) bar(g, 14, y + 20, 30, 4, '#7d7a75')
    room.tasks.filter((t) => t.ownerId === m.id).slice(0, 2).forEach((t, j) => {
      const x = 80 + j * 212
      bar(g, x, y, 204, 48, t.status === 'stuck' ? '#4a3a18' : t.status === 'done' ? '#1e1d1b' : '#2b2927', 5)
      bar(g, x + 10, y + 10, 70 + rand(i * 5 + j) * 60, 6, t.status === 'done' ? '#6b6964' : '#dedcd6')
      bar(g, x + 162, y + 10, 32, 6, STATUS[t.status])
      if (t.note) bar(g, x + 10, y + 23, 96 + rand(i * 9 + j) * 60, 4, t.status === 'stuck' ? '#e8b04a' : '#7d7a75')
      bar(g, x + 10, y + 37, 184, 3, '#3c3a37', 1)
      bar(g, x + 10, y + 37, 184 * (t.progress / 100), 3, STATUS[t.status], 1)
    })
  })
}
