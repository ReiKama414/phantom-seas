import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { useStore } from '../store'
import { PAL, U, W, sim } from '../shared'

const BASE_SPEED = 6
const env = { t: 0 }
const SUN_A = new THREE.Color('#ffa25a')
const SUN_B = new THREE.Color('#6a8cff')

function lerpC(out: THREE.Color, a: THREE.Color, b: THREE.Color, t: number) {
  return out.copy(a).lerp(b, t)
}

/** Advances time/travel, blends sunset<->ghost palettes, drives lights. */
export function Sim() {
  const sun = useRef<THREE.DirectionalLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)

  useEffect(() => {
    const apply = (m: string) =>
      gsap.to(env, { t: m === 'ghost' ? 1 : 0, duration: 3.5, ease: 'power2.inOut', overwrite: true })
    apply(useStore.getState().mode)
    return useStore.subscribe((s, p) => {
      if (s.mode !== p.mode) apply(s.mode)
    })
  }, [])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const st = useStore.getState()
    sim.t += dt
    sim.speed += (BASE_SPEED * st.speed - sim.speed) * (1 - Math.exp(-dt * 1.5))
    sim.wind += (st.wind - sim.wind) * (1 - Math.exp(-dt * 2))
    sim.wave += (st.wave - sim.wave) * (1 - Math.exp(-dt * 2))
    sim.travel += sim.speed * dt
    sim.modeT = env.t
    const m = env.t
    const a = PAL.sunset, b = PAL.ghost

    U.uTime.value = sim.t
    U.uTravel.value = sim.travel
    U.uWave.value = sim.wave
    U.uWind.value = sim.wind
    U.uMode.value = m
    U.uSpeedN.value = Math.min(sim.speed / BASE_SPEED, 2)
    lerpC(U.uZenith.value, a.zenith, b.zenith, m)
    lerpC(U.uMid.value, a.mid, b.mid, m)
    lerpC(U.uHorizon.value, a.horizon, b.horizon, m)
    lerpC(U.uHorizonGlow.value, a.glow, b.glow, m)
    lerpC(U.uSunColor.value, a.sun, b.sun, m)
    lerpC(U.uCloudLit.value, a.cloudLit, b.cloudLit, m)
    lerpC(U.uCloudShade.value, a.cloudShade, b.cloudShade, m)
    lerpC(U.uAmbient.value, a.ambient, b.ambient, m)
    U.uSunDir.value.copy(a.sunDir).lerp(b.sunDir, m).normalize()
    U.uSunStrength.value = a.sunStrength + (b.sunStrength - a.sunStrength) * m
    U.uDiscSize.value = a.disc + (b.disc - a.disc) * m
    U.uFog.value = a.fog + (b.fog - a.fog) * m
    lerpC(W.uDeep.value, a.deep, b.deep, m)
    lerpC(W.uShallow.value, a.shallow, b.shallow, m)
    lerpC(W.uFoamColor.value, a.foam, b.foam, m)
    lerpC(W.uGlowColor.value, a.glowCol, b.glowCol, m)
    W.uGlow.value = a.glowStr + (b.glowStr - a.glowStr) * m

    if (sun.current) {
      sun.current.position.copy(U.uSunDir.value).multiplyScalar(120)
      sun.current.intensity = 3.2 + (0.55 - 3.2) * m
      lerpC(sun.current.color, SUN_A, SUN_B, m)
    }
    if (hemi.current) {
      hemi.current.intensity = 1.5 + (0.7 - 1.5) * m
      lerpC(hemi.current.color, a.hemiSky, b.hemiSky, m)
      lerpC(hemi.current.groundColor, a.hemiGround, b.hemiGround, m)
    }
  }, -5)

  return (
    <>
      <directionalLight ref={sun} />
      <hemisphereLight ref={hemi} />
    </>
  )
}
