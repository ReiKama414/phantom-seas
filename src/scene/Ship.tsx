import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { U, sim } from '../shared'
import { waveHeight } from '../waves'
import { Sail, SailDef } from './Sails'
import { buildDeck, buildHull, halfBeam, keelY, skinX, topY, zOf } from './shipGeometry'

const C = (h: string) => new THREE.Color(h)

function woodTexture(stripes: number, dark = 0.55) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 256, 256)
  const h = 256 / stripes
  for (let i = 0; i < stripes; i++) {
    const v = 215 + Math.random() * 40
    g.fillStyle = `rgb(${v},${v},${v})`
    g.fillRect(0, i * h, 256, h - 2)
    g.fillStyle = `rgba(0,0,0,${dark})`
    g.fillRect(0, i * h + h - 2, 256, 2)
    for (let k = 0; k < 7; k++) {
      g.fillStyle = `rgba(0,0,0,${Math.random() * 0.13})`
      g.fillRect(Math.random() * 256, i * h + Math.random() * h, 30 + Math.random() * 90, 1)
    }
    const bx = Math.random() * 256
    g.fillStyle = 'rgba(0,0,0,.35)'
    g.fillRect(bx, i * h, 1.5, h - 2)
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function skullTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#000'
  g.fillRect(0, 0, 256, 256)
  g.fillStyle = '#fff'
  g.strokeStyle = '#fff'
  g.lineWidth = 14
  g.lineCap = 'round'
  g.beginPath(); g.arc(128, 108, 50, 0, Math.PI * 2); g.fill()
  g.fillRect(100, 140, 56, 36)
  g.fillStyle = '#000'
  g.beginPath(); g.arc(107, 106, 14, 0, Math.PI * 2); g.arc(149, 106, 14, 0, Math.PI * 2); g.fill()
  g.beginPath(); g.moveTo(128, 122); g.lineTo(120, 138); g.lineTo(136, 138); g.fill()
  g.strokeStyle = '#fff'
  g.beginPath(); g.moveTo(52, 190); g.lineTo(204, 222); g.moveTo(204, 190); g.lineTo(52, 222); g.stroke()
  return new THREE.CanvasTexture(c)
}

const flagVert = /* glsl */ `
uniform float uTime,uWind; varying vec2 vUv;
void main(){
  vUv=uv; vec3 p=position; float k=uv.x;
  p.z+=sin(uTime*(4.+uWind*2.)-uv.x*6.)*.28*k*(.5+.5*uWind);
  p.y+=sin(uTime*3.-uv.x*5.)*.07*k;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const flagFrag = /* glsl */ `
uniform sampler2D uMap; uniform float uMode; varying vec2 vUv;
void main(){
  float s=texture2D(uMap,vUv).r;
  vec3 tint=mix(vec3(1.,.55,.25),vec3(.3,1.6,1.3),uMode);
  vec3 cloth=mix(vec3(.04,.03,.03),vec3(.01,.04,.04),uMode);
  gl_FragColor=vec4(mix(cloth,tint,s),1.);
}`

function Spar({ a, b, r, r2, mat }: { a: [number, number, number]; b: [number, number, number]; r: number; r2?: number; mat: THREE.Material }) {
  const { pos, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b)
    const d = vb.clone().sub(va)
    return {
      len: d.length(),
      pos: va.clone().add(vb).multiplyScalar(0.5),
      quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()),
    }
  }, [a, b])
  return (
    <mesh position={pos} quaternion={quat} material={mat}>
      <cylinderGeometry args={[r2 ?? r, r, len, 8]} />
    </mesh>
  )
}

const BASE_Y = 1.1
const MASTS = [
  { z: -6.2, top: 23, r: 0.36, yards: [{ y: 7.5, w: 9.5, h: 5.8 }, { y: 13.2, w: 7.8, h: 5.2 }, { y: 18.2, w: 5.6, h: 4.1 }, { y: 21.6, w: 3.8, h: 3.2 }] },
  { z: 0.6, top: 27.5, r: 0.44, yards: [{ y: 8.2, w: 11.5, h: 6.8 }, { y: 15.4, w: 9.4, h: 6.5 }, { y: 21.2, w: 6.8, h: 5 }, { y: 25.6, w: 4.6, h: 3.8 }] },
  { z: 8, top: 19.5, r: 0.32, yards: [{ y: 9.2, w: 6.2, h: 4.6 }, { y: 14.2, w: 5, h: 4.2 }, { y: 18, w: 3.4, h: 3 }] },
]
const H = Math.PI / 2
const EXTRA_SAILS: SailDef[] = [
  { pos: [0, 12.5, 8.1], rotY: -H, flipY: true, w: 5.6, h: 9, tri: true },
  { pos: [0, 19, -6.6], rotY: H, flipY: true, w: 12.5, h: 12, tri: true },
  { pos: [0, 15, -6.6], rotY: H, flipY: true, w: 10, h: 9.5, tri: true },
  { pos: [0, 11.5, -6.4], rotY: H, flipY: true, w: 7.4, h: 7, tri: true },
  { pos: [0, 15, 0.2], rotY: H, flipY: true, w: 5.4, h: 6, tri: true },
  { pos: [0, 16, 7.6], rotY: H, flipY: true, w: 5.4, h: 6, tri: true },
]

function rigging() {
  const p: number[] = []
  const seg = (a: number[], b: number[]) => p.push(...a, ...b)
  for (const m of MASTS) {
    const hm = m.top * 0.62
    for (const side of [-1, 1]) {
      for (const dz of [-1.3, 0, 1.3]) {
        const t = (m.z + dz - zOf(0)) / (zOf(1) - zOf(0))
        const sx = side * (skinX(Math.min(Math.max(t, 0), 1), 0.05) - 0.1)
        seg([0, hm, m.z + dz * 0.2], [sx, 2.4, m.z + dz])
        if (dz < 1) {
          const dz2 = dz + 1.3
          for (let s = 0.12; s < 0.95; s += 0.1) {
            const ya = 2.4 + (hm - 2.4) * s
            const f = 1 - s
            seg([sx * f, ya, m.z + dz * (f + 0.2 * s)], [sx * f, ya, m.z + dz2 * (f + 0.2 * s)])
          }
        }
      }
    }
    // yard braces
    for (const y of m.yards) for (const side of [-1, 1]) seg([side * y.w * 0.5, y.y, m.z], [side * 4, 2.4, m.z + 3])
  }
  seg([0, 23, -6.2], [0, 6.4, -20.4])
  seg([0, 27.5, 0.6], [0, 23, -6.2])
  seg([0, 27.5, 0.6], [0, 19.5, 8])
  seg([0, 19.5, 8], [0, 4.2, 13.2])
  seg([0, 22, -6.2], [0, 3.4, -12.4])
  seg([0, 14, -6.2], [0, 12, 0.6])
  seg([0, 21, 0.6], [0, 15, 8])
  for (const side of [-1, 1]) {
    seg([side * 0.2, 6.4, -20.4], [side * 2.2, 3, -12])
    seg([side * 4.1, 2.6, 12.8], [0, 14, 8])
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  return g
}

function Flag({ pos, w, h, mat }: { pos: [number, number, number]; w: number; h: number; mat: THREE.Material }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, 14, 6)
    g.translate(w / 2, 0, 0)
    return g
  }, [w, h])
  return <mesh geometry={geo} material={mat} position={pos} rotation={[0, H, 0]} />
}

export function Ship() {
  const outer = useRef<THREE.Group>(null)
  const lantern = useRef<THREE.PointLight>(null)
  const deckLight = useRef<THREE.PointLight>(null)

  const hull = useMemo(buildHull, [])
  const deck = useMemo(buildDeck, [])
  const rig = useMemo(rigging, [])

  const mats = useMemo(() => {
    const hullTex = woodTexture(9)
    const deckTex = woodTexture(14)
    deckTex.repeat.set(1, 4)
    const lower = new THREE.MeshStandardMaterial({ map: hullTex, roughness: 0.75, side: THREE.DoubleSide })
    const stripe = new THREE.MeshStandardMaterial({ map: hullTex, roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide })
    const upper = new THREE.MeshStandardMaterial({ map: hullTex, roughness: 0.7, side: THREE.DoubleSide })
    const deckM = new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.85, side: THREE.DoubleSide })
    const spar = new THREE.MeshStandardMaterial({ roughness: 0.8 })
    const cabin = new THREE.MeshStandardMaterial({ map: hullTex, roughness: 0.7 })
    const white = new THREE.MeshStandardMaterial({ roughness: 0.5 })
    const win = new THREE.MeshBasicMaterial({ toneMapped: false })
    const lamp = new THREE.MeshBasicMaterial({ toneMapped: false })
    const dark = new THREE.MeshStandardMaterial({ color: '#0a0706', roughness: 0.9 })
    const line = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.7 })
    const flag = new THREE.ShaderMaterial({
      vertexShader: flagVert, fragmentShader: flagFrag, side: THREE.DoubleSide,
      uniforms: { ...U, uMap: { value: skullTexture() } },
    })
    return { lower, stripe, upper, deckM, spar, cabin, white, win, lamp, dark, line, flag }
  }, [])

  const windows = useMemo(() => {
    const out: { p: THREE.Vector3; ry: number; s: [number, number, number] }[] = []
    const add = (t: number, y: number, s: [number, number, number]) => {
      const top = topY(t), bot = keelY(t)
      const sv = Math.min(Math.max((top - y) / (top - bot), 0), 1)
      const dt = 0.01
      const dzdt = zOf(t + dt) - zOf(t)
      const dx = skinX(t + dt, sv) - skinX(t, sv)
      const ry = Math.atan2(dx, -dzdt) // yaw so the quad faces outward
      for (const side of [-1, 1])
        out.push({ p: new THREE.Vector3(side * (skinX(t, sv) + 0.03), y, zOf(t)), ry: side * (Math.PI / 2 - ry * 0), s })
    }
    for (let t = 0.16; t < 0.66; t += 0.042) add(t, 1.35, [0.36, 0.3, 0.16])
    for (let t = 0.03; t < 0.22; t += 0.05) add(t, topY(t) - 1.25, [0.36, 0.3, 0.16])
    return out
  }, [])
  const ports = useMemo(() => {
    const out: { p: THREE.Vector3; ry: number }[] = []
    for (let t = 0.2; t < 0.64; t += 0.042)
      for (const side of [-1, 1]) out.push({ p: new THREE.Vector3(side * (skinX(t, 0.5) + 0.02), 0.45, zOf(t)), ry: side * H })
    return out
  }, [])

  useFrame(() => {
    const m = sim.modeT
    const mix = (a: string, b: string, t = m) => C(a).lerp(C(b), t)
    mats.lower.color.copy(mix('#6b3322', '#10181b'))
    mats.upper.color.copy(mix('#8a3b24', '#16282b'))
    mats.stripe.color.copy(mix('#e0993e', '#5fe0cc'))
    mats.stripe.emissive.copy(mix('#000000', '#12584e'))
    mats.deckM.color.copy(mix('#9a6a44', '#2a3f40'))
    mats.cabin.color.copy(mix('#8f4a2c', '#1b2e31'))
    mats.spar.color.copy(mix('#4a2a1a', '#122022'))
    mats.white.color.copy(mix('#f2e2c8', '#8affe6'))
    mats.white.emissive.copy(mix('#000000', '#1fa890'))
    mats.line.color.copy(mix('#2a160c', '#2a8a80'))
    mats.win.color.copy(mix('#ff9a2a', '#5dffe0')).multiplyScalar(2.6 + 0.8 * m)
    mats.lamp.color.copy(mix('#ffb040', '#7dffe8')).multiplyScalar(4)
    if (lantern.current) {
      lantern.current.color.copy(mix('#ff8a30', '#40ffd0'))
      lantern.current.intensity = 55 + 25 * m
    }
    if (deckLight.current) {
      deckLight.current.color.copy(mix('#ff9040', '#40e8d0'))
      deckLight.current.intensity = 30 + 12 * m
    }
    const o = outer.current
    if (!o) return
    const t = sim.t, w = sim.wave, tr = sim.travel
    const h = (x: number, z: number) => waveHeight(x, z, t, w, tr)
    const hb = h(0, -9), hs = h(0, 9), hp = h(-4, 0), hst = h(4, 0), hc = h(0, 0)
    const heave = (hb + hs + hp + hst + hc) / 5
    const pitch = Math.atan2(hb - hs, 18) * 0.95
    const roll = Math.atan2(hst - hp, 8) * 0.95 + Math.sin(t * 0.55) * 0.012 * w
    const k = 0.12
    sim.heave += (heave - sim.heave) * k
    sim.pitch += (pitch - sim.pitch) * k
    sim.roll += (roll - sim.roll) * k
    o.position.y = sim.heave - 0.1
    o.rotation.x = sim.pitch
    o.rotation.z = sim.roll
  })

  const deckY = (t: number) => topY(t) - 0.95
  return (
    <group ref={outer}>
      <mesh geometry={hull} material={[mats.lower, mats.stripe, mats.upper]} />
      <mesh geometry={deck} material={mats.deckM} />

      {/* stern castle */}
      <mesh position={[0, deckY(0.05) + 1.1, 9.9]} material={mats.cabin}>
        <boxGeometry args={[5.9, 2.2, 6.2]} />
      </mesh>
      <mesh position={[0, deckY(0.05) + 2.95, 10.9]} material={mats.cabin}>
        <boxGeometry args={[5.2, 1.5, 4.2]} />
      </mesh>
      <mesh position={[0, deckY(0.05) + 3.8, 10.9]} material={mats.spar}>
        <boxGeometry args={[5.5, 0.22, 4.6]} />
      </mesh>
      {[-2.15, -1.1, 0, 1.1, 2.15].map((x) => (
        <group key={x}>
          <mesh position={[x, deckY(0.05) + 1.35, 13.03]} material={mats.win}>
            <boxGeometry args={[0.62, 0.5, 0.1]} />
          </mesh>
          <mesh position={[x * 0.9, deckY(0.05) + 3.0, 13.03]} material={mats.win}>
            <boxGeometry args={[0.55, 0.45, 0.1]} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 2.7, deckY(0.05) + 3.2, 12.8]} material={mats.lamp}>
          <sphereGeometry args={[0.24, 12, 8]} />
        </mesh>
      ))}
      <pointLight ref={lantern} position={[0, 4.4, 12]} distance={34} decay={2} />
      <pointLight ref={deckLight} position={[0, 3.4, -1]} distance={26} decay={2} />

      {/* forecastle and deck furniture */}
      <mesh position={[0, deckY(0.8) + 0.6, -8.6]} material={mats.cabin}>
        <boxGeometry args={[3.6, 1.2, 3]} />
      </mesh>
      <mesh position={[0, deckY(0.45) + 0.5, -3]} material={mats.dark}>
        <boxGeometry args={[2, 1, 2]} />
      </mesh>
      <mesh position={[0, deckY(0.45) + 0.7, 3.4]} material={mats.spar}>
        <cylinderGeometry args={[0.45, 0.55, 1.4, 10]} />
      </mesh>
      <mesh position={[0, deckY(0.27) + 0.9, 6.4]} rotation={[0, H, 0]} material={mats.spar}>
        <torusGeometry args={[0.6, 0.07, 6, 16]} />
      </mesh>

      {/* instanced side windows (emissive) + gun ports */}
      <Instances items={windows} geo={[1, 1, 1]} mat={mats.win} />
      <Instances items={ports.map((p) => ({ ...p, s: [0.62, 0.5, 0.12] as [number, number, number] }))} geo={[1, 1, 1]} mat={mats.dark} />

      {/* masts, yards, sails */}
      {MASTS.map((m, i) => (
        <group key={i}>
          <Spar a={[0, BASE_Y, m.z]} b={[0, m.top, m.z]} r={m.r} r2={m.r * 0.5} mat={mats.spar} />
          {m.yards.map((y, j) => (
            <group key={j}>
              <Spar a={[-y.w / 2 - 0.4, y.y, m.z]} b={[y.w / 2 + 0.4, y.y, m.z]} r={0.13} r2={0.09} mat={mats.spar} />
              <Sail def={{ pos: [0, y.y - 0.1, m.z], w: y.w, h: y.h }} seed={(i * 7 + j * 3 + 1) * 0.173} />
            </group>
          ))}
          <Flag pos={[0, m.top + 0.6, m.z]} w={i === 1 ? 3.2 : 2.4} h={i === 1 ? 1.8 : 1.3} mat={mats.flag} />
        </group>
      ))}
      <mesh position={[0, 14.4, 0.6]} material={mats.spar}>
        <cylinderGeometry args={[1.5, 1.1, 0.7, 12, 1, true]} />
      </mesh>
      <mesh position={[0, 11.8, -6.2]} material={mats.spar}>
        <cylinderGeometry args={[1.3, 1, 0.6, 12, 1, true]} />
      </mesh>
      <Spar a={[0, 3.4, -11.4]} b={[0, 6.5, -20.6]} r={0.26} r2={0.14} mat={mats.spar} />
      <Spar a={[0, 5.6, 8]} b={[0, 4, 14]} r={0.14} mat={mats.spar} />
      {EXTRA_SAILS.map((d, i) => (
        <Sail key={i} def={d} seed={0.31 + i * 0.41} />
      ))}
      <lineSegments geometry={rig} material={mats.line} />

      {/* figurehead */}
      <group position={[0, 3.3, -13.1]} rotation={[0.5, 0, 0]}>
        <mesh material={mats.white} position={[0, 0, -0.5]} rotation={[-H, 0, 0]}>
          <coneGeometry args={[0.38, 1.7, 10]} />
        </mesh>
        <mesh material={mats.white} position={[0, 0.25, -1.45]}>
          <sphereGeometry args={[0.3, 12, 10]} />
        </mesh>
        <mesh material={mats.white} position={[0.55, 0.1, -0.7]} rotation={[0, 0, -0.9]}>
          <coneGeometry args={[0.18, 1.1, 6]} />
        </mesh>
        <mesh material={mats.white} position={[-0.55, 0.1, -0.7]} rotation={[0, 0, 0.9]}>
          <coneGeometry args={[0.18, 1.1, 6]} />
        </mesh>
      </group>
    </group>
  )
}

function Instances({ items, geo, mat }: { items: { p: THREE.Vector3; ry: number; s?: [number, number, number] }[]; geo: [number, number, number]; mat: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useMemo(() => {
    // matrices are written once the mesh mounts (see ref callback below)
  }, [])
  return (
    <instancedMesh
      ref={(m) => {
        if (!m || ref.current === m) return
        ;(ref as React.MutableRefObject<THREE.InstancedMesh | null>).current = m
        const o = new THREE.Object3D()
        items.forEach((it, i) => {
          o.position.copy(it.p)
          o.rotation.set(0, it.ry, 0)
          o.scale.set(...(it.s ?? [0.36, 0.3, 0.16]))
          o.updateMatrix()
          m.setMatrixAt(i, o.matrix)
        })
        m.instanceMatrix.needsUpdate = true
      }}
      args={[undefined, undefined, items.length]}
      material={mat}
      frustumCulled={false}
    >
      <boxGeometry args={geo} />
    </instancedMesh>
  )
}

void halfBeam
