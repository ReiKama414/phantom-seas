import { create } from 'zustand'

export type Mode = 'sunset' | 'ghost'
export type View = 'follow' | 'port' | 'starboard' | 'bow' | 'top' | 'free'
export type Quality = 'low' | 'medium' | 'high'

interface State {
  mode: Mode
  view: View
  autoOrbit: boolean
  wind: number
  wave: number
  speed: number
  hideUI: boolean
  quality: Quality
  set: (p: Partial<State>) => void
}

export const useStore = create<State>((set) => ({
  mode: 'sunset',
  view: 'free',
  autoOrbit: true,
  wind: 1,
  wave: 1,
  speed: 1,
  hideUI: false,
  quality: 'high',
  set: (p) => set(p),
}))

export const QUALITY = {
  low: { dpr: 1, rings: 150, seg: 220, sparks: 300, souls: 90, birds: 5, spray: 160, msaa: 0 },
  medium: { dpr: 1.5, rings: 210, seg: 300, sparks: 700, souls: 200, birds: 8, spray: 320, msaa: 0 },
  high: { dpr: 2, rings: 260, seg: 384, sparks: 1400, souls: 380, birds: 12, spray: 600, msaa: 4 },
} as const
