import type { Light } from './hours'

/**
 * Draws the hackathon table. Each light was rendered on its own, once, with a path tracer; this adds
 * them up live. It also puts moving pictures on the two laptops and shifts the view a little with depth.
 */
export type Shape = 'land' | 'port'
const LAYERS = ['sky', 'horizon', 'sun', 'city', 'lamp', 'glow', 'depth'] as const
export const SIZE: Record<Shape, [number, number]> = { land: [1920, 1080], port: [900, 1600] }
type Quad = [number, number][]
/** Where each laptop screen sits in the picture, clockwise from its top left. The first two face us. */
export const SCREENS: Record<Shape, Quad[]> = {land: [[[0.51086, 0.61357], [0.59021, 0.60496], [0.60011, 0.70192], [0.5199, 0.71477]], [[0.80721, 0.58963], [0.88162, 0.58666], [0.89087, 0.67508], [0.81543, 0.67952]], [[0.65418, 0.59149], [0.58319, 0.59936], [0.57388, 0.685], [0.64392, 0.67399]], [[0.89593, 0.57564], [0.82894, 0.57912], [0.81791, 0.65362], [0.88375, 0.64881]]], port: [[[0.28615, 0.60578], [0.46741, 0.59824], [0.48699, 0.66597], [0.3039, 0.67653]], [[0.95457, 0.58442], [1.11868, 0.58157], [1.13614, 0.643], [0.96994, 0.64699]], [[0.61771, 0.58694], [0.45538, 0.59382], [0.43807, 0.65314], [0.59822, 0.64407]], [[1.16031, 0.57238], [1.01165, 0.57559], [0.99102, 0.62698], [1.13725, 0.62278]]]}

const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0.,1.); }`

const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D sky, horizon, sun, city, lamp, glow, depth, s0, s1;
uniform vec4 fit; uniform vec2 lean; uniform vec3 cSky, cHor, cCity; uniform float cSun, cLamp, time, fade;
uniform mat3 h0, h1; uniform vec2 px;
vec3 sq(vec3 c){ return c*c; }
float inside(vec2 q, vec2 w){ vec2 a = smoothstep(-w, w, q)*smoothstep(-w, w, 1.-q); return a.x*a.y; }
vec3 aces(vec3 x){ x *= 1.76; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
void main(){
  vec2 uv = vec2(v.x, 1.-v.y)*fit.xy + fit.zw, p = uv;
  for(int i=0;i<5;i++) p = uv + lean*(textureLod(depth, p, 0.).r - .5);
  vec3 c = sq(texture(sky,p).rgb)*.67*cSky + sq(texture(horizon,p).rgb)*.92*cHor + sq(texture(sun,p).rgb)*3.*cSun*vec3(1.,.54,.24)
         + sq(texture(lamp,p).rgb)*1.1*cLamp*vec3(1.,.62,.34);
  vec3 w = sq(texture(city,p).rgb) + .5*sq(textureLod(city,p,4.5).rgb);
  w *= cCity*1.7;
  c += w.r*vec3(1.,.4,.12) + w.g*vec3(1.,.63,.32) + w.b*vec3(.42,.66,1.);
  c += .3*sq(textureLod(lamp,p,5.).rgb)*cLamp*vec3(1.,.5,.22);
  vec3 a = h0*vec3(p,1.), b = h1*vec3(p,1.); vec2 q0 = a.xy/a.z, q1 = b.xy/b.z;
  vec2 w0 = fwidth(q0)*.8, w1 = fwidth(q1)*.8;
  float m0 = a.z>0. ? inside(q0,w0) : 0., m1 = b.z>0. ? inside(q1,w1) : 0.;
  float cut = (1.-inside(q0,w0+.02)*step(0.,a.z))*(1.-inside(q1,w1+.02)*step(0.,b.z));
  vec3 g = sq(texture(glow,p).rgb)*.12*cut;
  float flick = 1.+.12*sin(time*1.7)*sin(time*.63);
  c += (g.r*flick + g.g)*vec3(.72,.95,1.05)*1.5;
  c += pow(texture(s0,q0).rgb, vec3(2.2))*m0*.75 + pow(texture(s1,q1).rgb, vec3(2.2))*m1*.75;
  c = pow(aces(c), vec3(1./2.2));
  vec2 d = v-.5; c *= 1.-dot(d,d)*.28;
  c += (hash(gl_FragCoord.xy+fract(time)*61.)-.5)*.022;
  o = vec4(c*fade, 1.);
}`

/** The matrix that takes a point in the picture to a point on a screen. */
function toScreen(q: Quad): number[] {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3
  const dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3
  const det = dx1 * dy2 - dx2 * dy1
  const g = (sx * dy2 - dx2 * sy) / det, h = (dx1 * sy - sx * dy1) / det
  const [a, b, c, d, e, f] = [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0]
  // inverse by cofactors, written out column by column for WebGL
  const m = [e - f * h, f * g - d, d * h - e * g, c * h - b, a - c * g, b * g - a * h, b * f - c * e, c * d - a * f, a * e - b * d]
  const s = a * m[0] + b * m[1] + c * m[2] > 0 ? 1 : -1
  return m.map((v) => v * s)
}

/** How the picture fills a box: the part of it that shows, as scale and offset. `focus` is the point to keep in view. */
export function cover(shape: Shape, w: number, h: number, focus: [number, number]) {
  const [iw, ih] = SIZE[shape]
  const k = Math.max(w / iw, h / ih) * 1.03
  const sx = w / (iw * k), sy = h / (ih * k)
  return { sx, sy, x: Math.min(1 - sx, Math.max(0, focus[0] - sx / 2)), y: Math.min(1 - sy, Math.max(0, focus[1] - sy / 2)) }
}

export interface Night { draw(light: Light, at: { time: number; lean: [number, number]; fade: number }): void; resize(): void; screens(dirty: 0 | 1): void; end(): void }

export async function startNight(canvas: HTMLCanvasElement, shape: Shape, focus: [number, number], pictures: [HTMLCanvasElement, HTMLCanvasElement], stop: AbortSignal): Promise<Night | null> {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  const bitmaps = await Promise.all(LAYERS.map(async (l) => {
    const r = await fetch(`/scene/${shape}-${l}.${l === 'depth' ? 'webp' : 'avif'}`, { signal: stop })
    if (!r.ok) throw new Error(`${l}: ${r.status}`)
    return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  }))
  if (stop.aborted) return null

  const make = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s }
  const prog = gl.createProgram()
  gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT))
  gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.error(gl.getProgramInfoLog(prog))
    return null
  }
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const pos = gl.getAttribLocation(prog, 'p')
  gl.enableVertexAttribArray(pos)
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)

  const u = (name: string) => gl.getUniformLocation(prog, name)
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
  const bind = (unit: number, name: string, src: TexImageSource, mips: boolean) => {
    const t = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src)
    if (mips) gl.generateMipmap(gl.TEXTURE_2D)
    gl.uniform1i(u(name), unit)
    return t
  }
  LAYERS.forEach((l, i) => { bind(i, l, bitmaps[i], l !== 'depth'); bitmaps[i].close() })
  const screenTextures = pictures.map((c, i) => bind(LAYERS.length + i, `s${i}`, c, true))
  gl.uniformMatrix3fv(u('h0'), false, toScreen(SCREENS[shape][0]))
  gl.uniformMatrix3fv(u('h1'), false, toScreen(SCREENS[shape][1]))
  const at = Object.fromEntries(['fit', 'lean', 'cSky', 'cHor', 'cCity', 'cSun', 'cLamp', 'time', 'fade'].map((n) => [n, u(n)]))

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    // the pictures hold no more detail than this, so more pixels would only cost battery
    const dpr = Math.min(window.devicePixelRatio || 1, 2, (SIZE[shape][0] * 1.15) / w)
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    gl.viewport(0, 0, canvas.width, canvas.height)
    const f = cover(shape, w, h, focus)
    gl.uniform4f(at.fit, f.sx, f.sy, f.x, f.y)
  }
  resize()
  return {
    resize,
    draw(l, { time, lean, fade }) {
      gl.uniform3fv(at.cSky, l.sky)
      gl.uniform3fv(at.cHor, l.horizon)
      gl.uniform3fv(at.cCity, l.city)
      gl.uniform1f(at.cSun, l.sun)
      gl.uniform1f(at.cLamp, l.lamp)
      gl.uniform2fv(at.lean, lean)
      gl.uniform1f(at.time, time)
      gl.uniform1f(at.fade, fade)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    screens(i) {
      gl.activeTexture(gl.TEXTURE0 + LAYERS.length + i)
      gl.bindTexture(gl.TEXTURE_2D, screenTextures[i])
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, pictures[i])
      gl.generateMipmap(gl.TEXTURE_2D)
    },
    end() { gl.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}
