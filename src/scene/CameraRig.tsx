import { useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import { useStore, View } from '../store'
import { sim } from '../shared'
import { waveHeight } from '../waves'

/** Goal values (tweened by GSAP / user input) and the damped values actually used. */
const goal = { az: 0.7, el: 0.2, dist: 52, ty: 8 }
const cur = { ...goal }

const PRESETS: Record<Exclude<View, 'free'>, { az: number; el: number; dist: number; ty: number }> = {
  follow: { az: 0, el: 0.2, dist: 40, ty: 8 },
  port: { az: -Math.PI / 2, el: 0.1, dist: 44, ty: 8.5 },
  starboard: { az: Math.PI / 2, el: 0.1, dist: 44, ty: 8.5 },
  bow: { az: Math.PI + 0.62, el: 0.2, dist: 40, ty: 8 },
  top: { az: 0.35, el: 1.05, dist: 56, ty: 6 },
}

const wrapTo = (from: number, to: number) => from + ((((to - from + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const minDist = (el: number) => 18 + 22 * clamp((el - 0.5) / 0.8, 0, 1)

export function CameraRig() {
  const { gl, camera } = useThree()

  useEffect(() => {
    const el = gl.domElement
    let drag = false, lx = 0, ly = 0
    const down = (e: PointerEvent) => {
      drag = true; lx = e.clientX; ly = e.clientY
      el.setPointerCapture(e.pointerId)
      gsap.killTweensOf(goal)
      if (useStore.getState().view !== 'free') useStore.getState().set({ view: 'free' })
    }
    const move = (e: PointerEvent) => {
      if (!drag) return
      goal.az -= (e.clientX - lx) * 0.005
      goal.el = clamp(goal.el + (e.clientY - ly) * 0.004, 0.03, 1.4)
      lx = e.clientX; ly = e.clientY
    }
    const up = (e: PointerEvent) => { drag = false; el.releasePointerCapture(e.pointerId) }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      goal.dist = clamp(goal.dist * Math.exp(e.deltaY * 0.001), 16, 120)
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('wheel', wheel, { passive: false })

    const unsub = useStore.subscribe((s, p) => {
      if (s.view !== p.view && s.view !== 'free') {
        const t = PRESETS[s.view]
        gsap.to(goal, { az: wrapTo(goal.az, t.az), el: t.el, dist: t.dist, ty: t.ty, duration: 2.8, ease: 'power3.inOut', overwrite: true })
      }
    })
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('wheel', wheel)
      unsub()
    }
  }, [gl])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const st = useStore.getState()
    if (st.autoOrbit && !gsap.isTweening(goal)) {
      goal.az += dt * 0.08
      if (st.view === 'free') goal.el += (0.2 + 0.07 * Math.sin(sim.t * 0.1) - goal.el) * dt * 0.3
    }
    const k = 1 - Math.exp(-dt * 4)
    cur.az += (goal.az - cur.az) * k
    cur.el += (goal.el - cur.el) * k
    cur.dist += (goal.dist - cur.dist) * k
    cur.ty += (goal.ty - cur.ty) * k
    const d = Math.max(cur.dist, minDist(cur.el))
    const t = sim.t
    const ce = Math.cos(cur.el)
    const x = Math.sin(cur.az) * ce * d + Math.sin(t * 0.37) * 0.15
    let y = cur.ty + Math.sin(cur.el) * d + Math.sin(t * 0.29) * 0.12
    const z = Math.cos(cur.az) * ce * d
    y = Math.max(y, waveHeight(x, z, sim.t, sim.wave, sim.travel) + 2.2)
    camera.position.set(x, y, z)
    camera.lookAt(0, cur.ty + sim.heave * 0.5, 0)
  })
  return null
}
