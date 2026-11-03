import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useControls } from 'leva'
import { U, sim } from '../shared'
import { QUALITY, useStore } from '../store'

export function Effects() {
  const q = useStore((s) => s.quality)
  const bloom = useRef<any>(null)
  const vig = useRef<any>(null)
  const tm = useRef<any>(null)
  const dbg = useControls('Debug', {
    bloom: { value: 1, min: 0, max: 3, step: 0.05 },
    exposure: { value: 1, min: 0.3, max: 2.5, step: 0.05 },
    vignette: { value: 1, min: 0, max: 2, step: 0.05 },
    foam: { value: 1, min: 0, max: 2, step: 0.05 },
  })

  useFrame(() => {
    const m = sim.modeT
    if (bloom.current) bloom.current.intensity = (0.5 + 0.1 * m) * dbg.bloom
    if (vig.current) vig.current.darkness = 0.5 * dbg.vignette
    if (tm.current) tm.current.adaptiveLuminanceMaterial && void 0
    U.uFoam.value = dbg.foam
  })

  return (
    <EffectComposer multisampling={QUALITY[q].msaa} key={q}>
      <Bloom ref={bloom} mipmapBlur luminanceThreshold={0.95} luminanceSmoothing={0.25} radius={0.72} intensity={0.6} />
      <Vignette ref={vig} offset={0.3} darkness={0.5} />
      <ToneMapping ref={tm} mode={ToneMappingMode.ACES_FILMIC} />
      {q === 'low' ? <SMAA /> : <></>}
    </EffectComposer>
  )
}
