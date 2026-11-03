import * as THREE from 'three'

const C = (h: string) => new THREE.Color(h)
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize()

/** Uniform objects shared by every custom material (same refs => update once per frame). */
export const U = {
  uTime: { value: 0 },
  uTravel: { value: 0 },
  uWave: { value: 1 },
  uWind: { value: 1 },
  uMode: { value: 0 },
  uSpeedN: { value: 1 },
  uSunDir: { value: V(-0.75, 0.13, -0.65) },
  uSunColor: { value: C('#ffb35c') },
  uZenith: { value: C('#1c0b45') },
  uMid: { value: C('#7a2a80') },
  uHorizon: { value: C('#ff8a55') },
  uHorizonGlow: { value: C('#ff6a30') },
  uSunStrength: { value: 1 },
  uDiscSize: { value: 0.0004 },
  uCloudLit: { value: C('#ff9a6a') },
  uCloudShade: { value: C('#3b1760') },
  uAmbient: { value: C('#7a3a8a') },
  uFog: { value: 0.0004 },
  uFoam: { value: 1 },
}

export const PAL = {
  sunset: {
    zenith: C('#1c0b45'), mid: C('#8a2f9a'), horizon: C('#ff7a5a'), glow: C('#ff5a28'),
    sun: C('#ffb35c'), cloudLit: C('#ff9a6a'), cloudShade: C('#3b1760'), ambient: C('#7a3a8a'),
    deep: C('#0a2f4a'), shallow: C('#17a39a'), foam: C('#ffe9dc'),
    sunDir: V(-0.75, 0.13, -0.65), sunStrength: 1, disc: 0.0004, fog: 0.0004,
    glowCol: C('#ff7a2a'), glowStr: 0.35, hemiSky: C('#a05ab0'), hemiGround: C('#1a6a70'),
  },
  ghost: {
    zenith: C('#02081a'), mid: C('#0a2a40'), horizon: C('#1b5a66'), glow: C('#2a8a90'),
    sun: C('#9fd8ff'), cloudLit: C('#2a5a70'), cloudShade: C('#050d1a'), ambient: C('#103040'),
    deep: C('#041b2e'), shallow: C('#0e6f86'), foam: C('#9fe8ee'),
    sunDir: V(0.55, 0.5, -0.65), sunStrength: 0.35, disc: 0.0007, fog: 0.0009,
    glowCol: C('#2affd0'), glowStr: 0.3, hemiSky: C('#1a3a6a'), hemiGround: C('#062030'),
  },
}

/** Water-only uniforms (kept here so Sim can lerp them). */
export const W = {
  uDeep: { value: C('#0a2f4a') },
  uShallow: { value: C('#17a39a') },
  uFoamColor: { value: C('#ffe9dc') },
  uGlowColor: { value: C('#ff7a2a') },
  uGlow: { value: 0.35 },
}

/** Mutable simulation state read by components every frame. */
export const sim = {
  t: 0,
  travel: 0,
  speed: 6,
  wind: 1,
  wave: 1,
  modeT: 0,
  heave: 0,
  pitch: 0,
  roll: 0,
}
