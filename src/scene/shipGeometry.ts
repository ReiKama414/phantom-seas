import * as THREE from 'three'

export const SHIP = { L: 26, B: 4.2 }

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}

/** t: 0 stern -> 1 bow */
export function halfBeam(t: number) {
  const mid = 0.38
  if (t < mid) return SHIP.B * (0.74 + 0.26 * Math.sin((t / mid) * Math.PI * 0.5))
  const u = (t - mid) / (1 - mid)
  return SHIP.B * Math.pow(Math.max(Math.cos(u * Math.PI * 0.5), 0), 0.9)
}
export function topY(t: number) {
  const sa = clamp(1 - t / 0.3)
  const sb = clamp((t - 0.66) / 0.34)
  return 2.1 + 1.25 * sa * sa + 1.7 * sb * sb
}
export function keelY(t: number) {
  return -2.3 * (1 - 0.85 * Math.pow(Math.abs(t - 0.42) / 0.58, 2.5))
}
export const zOf = (t: number) => SHIP.L / 2 - SHIP.L * t

/** x offset of the hull skin at parameter s (0 gunwale .. 1 keel) */
export function skinX(t: number, s: number) {
  return halfBeam(t) * Math.sqrt(Math.max(0, 1 - Math.pow(s, 2.4))) * (1 - 0.1 * Math.pow(1 - s, 2))
}

/** Lofted hull with 4 material groups: 0 lower, 1 stripe, 2 upper bulwark, 3 transom */
export function buildHull() {
  const T = 56, S = 12
  const rv = 2 * S + 1
  const pos: number[] = [], uv: number[] = []
  for (let i = 0; i <= T; i++) {
    const t = i / T
    const top = topY(t), bot = keelY(t), hb = halfBeam(t)
    for (let k = 0; k < rv; k++) {
      // k 0..S port gunwale->keel, then starboard keel->gunwale
      const side = k <= S ? -1 : 1
      const j = k <= S ? k : 2 * S - k
      const s = j / S
      const x = side * skinX(t, s)
      const y = top + (bot - top) * s
      pos.push(x, y, zOf(t))
      uv.push(t * SHIP.L / 5, (k / (rv - 1)) * 5)
    }
    void hb
  }
  const lower: number[] = [], stripe: number[] = [], upper: number[] = []
  for (let i = 0; i < T; i++)
    for (let k = 0; k < rv - 1; k++) {
      const a = i * rv + k, b = a + rv
      const j = k < S ? k + 0.5 : 2 * S - k - 0.5
      const s = j / S
      const tgt = s > 0.38 ? lower : s > 0.27 ? stripe : upper
      tgt.push(a, b, a + 1, a + 1, b, b + 1)
    }
  // transom: own vertices (flat +z normals), fan from the centre
  const cap: number[] = []
  const base = pos.length / 3
  for (let k = 0; k < rv; k++) { pos.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]); uv.push(k / rv, 0) }
  const cy = (topY(0) + keelY(0)) / 2
  pos.push(0, cy, zOf(0)); uv.push(0.5, 0.5)
  const c = pos.length / 3 - 1
  for (let k = 0; k < rv; k++) cap.push(c, base + k, base + ((k + 1) % rv))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  const all = [...lower, ...stripe, ...upper, ...cap]
  g.setIndex(all)
  g.addGroup(0, lower.length, 0)
  g.addGroup(lower.length, stripe.length, 1)
  g.addGroup(lower.length + stripe.length, upper.length, 2)
  g.addGroup(lower.length + stripe.length + upper.length, cap.length, 2)
  g.computeVertexNormals()
  return g
}

export function buildDeck() {
  const T = 40, X = 6
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (let i = 0; i <= T; i++) {
    const t = i / T
    const y = topY(t) - 0.95
    const hb = skinX(t, 0.12) - 0.05
    for (let k = 0; k <= X; k++) {
      pos.push(-hb + (2 * hb * k) / X, y, zOf(t))
      uv.push(k / X * 2, t * SHIP.L / 2)
    }
  }
  for (let i = 0; i < T; i++)
    for (let k = 0; k < X; k++) {
      const a = i * (X + 1) + k, b = a + X + 1
      idx.push(a, a + 1, b, a + 1, b + 1, b)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Sail patch grid. `fn(u,v)` returns local [x,y] ; attributes: aUv, aSize, aSeed */
export function buildSail(w: number, h: number, seed: number, tri = false, nx = 14, ny = 12) {
  const pos: number[] = [], uvs: number[] = [], idx: number[] = []
  for (let j = 0; j <= ny; j++) {
    const v = j / ny
    for (let i = 0; i <= nx; i++) {
      const u = i / nx
      let x: number, y: number
      if (tri) {
        // apex at v=0 (u irrelevant), base edge at v=1 spans [0,w]
        x = u * w * v
        y = v * h
      } else {
        x = (u - 0.5) * w * (0.86 + 0.14 * v)
        y = (v - 1) * h
      }
      pos.push(x, y, 0)
      uvs.push(u, v)
    }
  }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + nx + 1
      idx.push(a, a + 1, b, a + 1, b + 1, b)
    }
  const n = pos.length / 3
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aUv', new THREE.Float32BufferAttribute(uvs, 2))
  g.setAttribute('aSize', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [w, h]).flat(), 2))
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(new Array(n).fill(seed), 1))
  g.setIndex(idx)
  return g
}
