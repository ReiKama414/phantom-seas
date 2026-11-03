const defs = [
  { len: 90, amp: 0.9, ang: 0.5 },
  { len: 57, amp: 0.55, ang: -0.6 },
  { len: 34, amp: 0.32, ang: 1.0 },
  { len: 21, amp: 0.2, ang: -1.3 },
  { len: 12, amp: 0.1, ang: 0.2 },
  { len: 7, amp: 0.05, ang: 2.0 },
  { len: 4, amp: 0.025, ang: -2.5 },
]

export const WAVES = defs.map((d) => {
  const k = (Math.PI * 2) / d.len
  return { dx: Math.sin(d.ang), dz: Math.cos(d.ang), k, w: Math.sqrt(9.8 * k), amp: d.amp }
})

/** Mirror of waveEval in glsl.ts (ship frame). */
export function waveHeight(x: number, z: number, t: number, wave: number, travel: number) {
  const qz = z - travel
  let h = 0
  for (const w of WAVES) {
    const th = w.k * (w.dx * x + w.dz * qz) - w.w * t
    h += w.amp * (Math.exp(Math.sin(th) - 1) - 0.4658)
  }
  return h * wave
}
