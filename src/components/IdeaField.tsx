import { useEffect, useRef } from 'react'

/**
 * "Constellation of ideas" background: drifting points that link up when close,
 * reach toward the cursor, and every so often one sparks with a ripple.
 * Canvas-based, sized to the device pixel ratio, paused when off screen,
 * and frozen to a single still frame for people who prefer reduced motion.
 */
export function IdeaField() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    type P = { x: number; y: number; vx: number; vy: number; r: number; glow: number }
    type Ripple = { x: number; y: number; t: number }
    let pts: P[] = []
    let ripples: Ripple[] = []
    let w = 0
    let h = 0
    let dpr = 1
    const mouse = { x: -9999, y: -9999, active: false }
    let raf = 0
    let visible = true
    let last = performance.now()
    let nextSpark = last + 900

    const LINK = 132
    const REACH = 200
    const INK = '236,235,231'

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = rect.width
      h = rect.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.min(340, Math.max(50, Math.round((w * h) / 8500)))
      pts = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        r: Math.random() * 1.3 + 0.6,
        glow: 0,
      }))
    }

    const draw = (dt: number) => {
      ctx.clearRect(0, 0, w, h)

      // move
      for (const p of pts) {
        if (!reduced) {
          p.x += p.vx * dt
          p.y += p.vy * dt
          if (mouse.active) {
            const dx = mouse.x - p.x
            const dy = mouse.y - p.y
            const d = Math.hypot(dx, dy)
            if (d < REACH && d > 1) {
              const pull = (1 - d / REACH) * 0.012 * dt
              p.x += dx * pull * 0.08
              p.y += dy * pull * 0.08
            }
          }
          if (p.x < -20) p.x = w + 20
          if (p.x > w + 20) p.x = -20
          if (p.y < -20) p.y = h + 20
          if (p.y > h + 20) p.y = -20
        }
        p.glow = Math.max(0, p.glow - 0.006 * dt)
      }

      // links between nearby ideas
      ctx.lineWidth = 1
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i]
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j]
          const dx = a.x - b.x
          const dy = a.y - b.y
          const d2 = dx * dx + dy * dy
          if (d2 < LINK * LINK) {
            const k = 1 - Math.sqrt(d2) / LINK
            const boost = Math.max(a.glow, b.glow)
            ctx.strokeStyle = `rgba(${INK},${(0.11 + boost * 0.4) * k})`
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.stroke()
          }
        }
      }

      // cursor reaches out to nearby ideas
      if (mouse.active) {
        for (const p of pts) {
          const d = Math.hypot(mouse.x - p.x, mouse.y - p.y)
          if (d < REACH) {
            const k = 1 - d / REACH
            ctx.strokeStyle = `rgba(${INK},${0.32 * k})`
            ctx.beginPath()
            ctx.moveTo(mouse.x, mouse.y)
            ctx.lineTo(p.x, p.y)
            ctx.stroke()
            p.glow = Math.max(p.glow, k * 0.7)
          }
        }
        const g = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, REACH)
        g.addColorStop(0, `rgba(${INK},0.06)`)
        g.addColorStop(1, `rgba(${INK},0)`)
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(mouse.x, mouse.y, REACH, 0, Math.PI * 2)
        ctx.fill()
      }

      // points
      for (const p of pts) {
        const a = 0.45 + p.glow * 0.55
        ctx.fillStyle = `rgba(${INK},${a})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r + p.glow * 1.8, 0, Math.PI * 2)
        ctx.fill()
        if (p.glow > 0.25) {
          ctx.fillStyle = `rgba(${INK},${p.glow * 0.12})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, 10 + p.glow * 10, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // sparks: a new idea lights up and ripples out
      for (const r of ripples) {
        r.t += 0.012 * dt
        const rad = 6 + r.t * 70
        ctx.strokeStyle = `rgba(${INK},${Math.max(0, 0.5 * (1 - r.t))})`
        ctx.beginPath()
        ctx.arc(r.x, r.y, rad, 0, Math.PI * 2)
        ctx.stroke()
      }
      ripples = ripples.filter((r) => r.t < 1)
    }

    const loop = (t: number) => {
      const dt = Math.min(3, (t - last) / 16.67)
      last = t
      locate()
      if (t > nextSpark && pts.length) {
        const p = pts[Math.floor(Math.random() * pts.length)]
        p.glow = 1
        ripples.push({ x: p.x, y: p.y, t: 0 })
        nextSpark = t + 1100 + Math.random() * 1600
      }
      draw(dt)
      if (visible) raf = requestAnimationFrame(loop)
    }

    // pointer moves only record coordinates; the canvas position is read once per frame, and only while visible
    const pointer = { cx: 0, cy: 0, dirty: false }
    const locate = () => {
      if (!pointer.dirty) return
      pointer.dirty = false
      const rect = canvas.getBoundingClientRect()
      const x = pointer.cx - rect.left
      const y = pointer.cy - rect.top
      mouse.active = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height
      mouse.x = x
      mouse.y = y
    }
    const onMove = (e: PointerEvent) => {
      if (!visible) return
      pointer.cx = e.clientX
      pointer.cy = e.clientY
      pointer.dirty = true
      if (reduced) { locate(); draw(0) }
    }
    const onLeave = () => { mouse.active = false; if (reduced) draw(0) }

    resize()
    if (reduced) draw(0)
    else raf = requestAnimationFrame(loop)

    const io = new IntersectionObserver(([entry]) => {
      const was = visible
      visible = entry.isIntersecting
      if (visible && !was && !reduced) {
        last = performance.now()
        raf = requestAnimationFrame(loop)
      }
    })
    io.observe(canvas)

    const ro = new ResizeObserver(() => { resize(); if (reduced) draw(0) })
    ro.observe(canvas)
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <canvas ref={ref} className="absolute inset-0 size-full" />
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-soot to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-soot to-transparent" />
    </div>
  )
}
