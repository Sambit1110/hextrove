import { useEffect, useRef, useState, type RefObject } from 'react'
import { useReducedMotion } from 'motion/react'
import type { Room } from '../../worker/src/model'
import { cn } from '@/lib/utils'
import { lightAt } from './hours'
import { startNight, type Shape } from './night'
import { drawBoard, drawCode, makeScreen } from './screens'

/** Phones get a tall version of the same room. */
export const shapeFor = (w: number, h: number): Shape => (w / h < 0.95 ? 'port' : 'land')
export const FOCUS: Record<Shape, [number, number]> = { land: [0.56, 0.5], port: [0.5, 0.5] }

interface Props {
  /** The hour to light the room for, read on every frame so it can move without re-rendering. */
  hour: RefObject<number>
  /** What the board on the laptop shows. Left out, it stays as it was drawn first. */
  room?: () => { room: Room; now: number }
  /** A still of the room for before it loads, and for browsers that can't draw it. */
  poster: string
  className?: string
  onShape?(s: Shape): void
}

export function Scene({ hour, room, poster, className, onShape }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const calm = useReducedMotion()
  const [shape, setShape] = useState<Shape>(() => shapeFor(innerWidth, innerHeight))
  const [ready, setReady] = useState(false)
  const getRoom = useRef(room)
  useEffect(() => { getRoom.current = room }, [room])
  useEffect(() => { onShape?.(shape) }, [shape, onShape])

  useEffect(() => {
    const el = box.current!
    const ro = new ResizeObserver(() => setShape(shapeFor(el.clientWidth, el.clientHeight)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const el = box.current!
    const cv = canvas.current!
    const stop = new AbortController()
    const pics: [HTMLCanvasElement, HTMLCanvasElement] = [makeScreen(), makeScreen()]
    const paintScreens = (t: number) => {
      drawCode(pics[0], t)
      const r = getRoom.current?.()
      if (r) drawBoard(pics[1], r.room, r.now)
    }
    paintScreens(20)
    let raf = 0
    let seen = false
    let lastFrame = 0
    let lastScreens = 0
    const want = [0, 0]
    const lean: [number, number] = [0, 0]
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      want[0] = (e.clientX / innerWidth - 0.5) * 0.016
      want[1] = (e.clientY / innerHeight - 0.5) * 0.009
    }
    let end = () => {}

    // let the page settle first: the still picture is already up
    const settled = new Promise<void>((go) => {
      if ('requestIdleCallback' in window) requestIdleCallback(() => go(), { timeout: 1500 })
      else setTimeout(go, 250)
    })
    void settled.then(() => stop.signal.aborted ? null : startNight(cv, shape, FOCUS[shape], pics, stop.signal)).then((night) => {
      if (!night) return
      if (stop.signal.aborted) { night.end(); return }
      const t0 = performance.now()
      const frame = (t: number) => {
        raf = seen && !document.hidden ? requestAnimationFrame(frame) : 0
        if (t - lastFrame < 30) return
        lastFrame = t
        // a slow drift keeps it alive when nobody is moving the mouse
        const s = (t - t0) / 1000
        const drift = calm ? 0 : 0.0035
        for (const i of [0, 1]) lean[i] += ((calm ? 0 : want[i]) - lean[i]) * 0.06
        if (t - lastScreens > 200 && !calm) {
          lastScreens = t
          paintScreens(20 + s)
          night.screens(0)
          night.screens(1)
        }
        night.draw(lightAt(hour.current), { time: calm ? 0 : s, lean: [lean[0] + Math.sin(s * 0.21) * drift, lean[1] + Math.cos(s * 0.17) * drift * 0.5], fade: 1 })
      }
      const wake = () => { if (!raf && seen && !document.hidden) raf = requestAnimationFrame(frame) }
      const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake() })
      io.observe(el)
      const ro = new ResizeObserver(() => { night.resize(); night.draw(lightAt(hour.current), { time: 0, lean, fade: 1 }) })
      ro.observe(el)
      const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; setReady(false) }
      cv.addEventListener('webglcontextlost', lost)
      document.addEventListener('visibilitychange', wake)
      window.addEventListener('pointermove', move, { passive: true })
      night.draw(lightAt(hour.current), { time: 0, lean, fade: 1 })
      setReady(true)
      end = () => {
        cancelAnimationFrame(raf)
        io.disconnect()
        ro.disconnect()
        cv.removeEventListener('webglcontextlost', lost)
        document.removeEventListener('visibilitychange', wake)
        window.removeEventListener('pointermove', move)
        night.end()
      }
    }).catch(() => { /* the still picture stays up */ })
    return () => { stop.abort(); end(); setReady(false) }
  }, [shape, calm, hour])

  return (
    <div ref={box} aria-hidden className={cn('absolute inset-0 overflow-hidden bg-[#0c0c0e]', className)}>
      <div className="still"><img src={`/scene/${shape}-${poster}.avif`} alt="" /></div>
      {/* a lost context can't be used again, so a new shape gets a new canvas */}
      <canvas key={`${shape}${calm}`} ref={canvas} className={cn('absolute inset-0 size-full transition-opacity duration-1000', ready ? 'opacity-100' : 'opacity-0')} />
    </div>
  )
}
