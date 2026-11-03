import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { Leva } from 'leva'
import { QUALITY, useStore } from './store'
import { Sim } from './scene/Sim'
import { Ocean } from './scene/Ocean'
import { Sky } from './scene/Sky'
import { Ship } from './scene/Ship'
import { Particles } from './scene/Particles'
import { Birds } from './scene/Birds'
import { CameraRig } from './scene/CameraRig'
import { Effects } from './scene/Effects'
import { Panel } from './ui/Panel'

const debug = typeof location !== 'undefined' && location.search.includes('debug')

export default function App() {
  const quality = useStore((s) => s.quality)
  const [factor, setFactor] = useState(1)
  const maxDpr = Math.min(window.devicePixelRatio || 1, QUALITY[quality].dpr)
  const dpr = Math.max(0.6, maxDpr * factor)

  return (
    <>
      <Canvas
        flat
        dpr={dpr}
        camera={{ fov: 42, near: 0.5, far: 20000, position: [20, 12, 40] }}
        gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      >
        <PerformanceMonitor
          onDecline={() => setFactor((f) => Math.max(0.55, f - 0.15))}
          onIncline={() => setFactor((f) => Math.min(1, f + 0.1))}
        />
        <Sim />
        <Sky />
        <Ocean />
        <Ship />
        <Particles />
        <Birds />
        <CameraRig />
        <Effects />
      </Canvas>
      <Leva hidden={!debug} collapsed />
      <Panel />
    </>
  )
}
