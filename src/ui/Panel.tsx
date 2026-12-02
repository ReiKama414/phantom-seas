import { useEffect } from 'react'
import { Quality, View, useStore } from '../store'

const VIEWS: { id: Exclude<View, 'free'>; label: string }[] = [
  { id: 'follow', label: 'Stern' },
  { id: 'port', label: 'Port' },
  { id: 'starboard', label: 'Starboard' },
  { id: 'bow', label: 'Bow' },
  { id: 'top', label: 'Overhead' },
]

function Slider({ label, k, max }: { label: string; k: 'wind' | 'wave' | 'speed'; max: number }) {
  const v = useStore((s) => s[k])
  const set = useStore((s) => s.set)
  return (
    <label className="row slider">
      <span>{label}</span>
      <input type="range" min={0} max={max} step={0.01} value={v} onChange={(e) => set({ [k]: +e.target.value })} />
      <em>{v.toFixed(1)}</em>
    </label>
  )
}

export function Panel() {
  const s = useStore()
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'h') useStore.setState((p) => ({ hideUI: !p.hideUI }))
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [])

  if (s.hideUI)
    return (
      <button className="reveal" onClick={() => s.set({ hideUI: false })} title="Show UI (H)">
        ◌
      </button>
    )

  return (
    <div className="panel">
      <div className="title">PHANTOM SEAS</div>
      <div className="seg">
        <button className={s.mode === 'sunset' ? 'on' : ''} onClick={() => s.set({ mode: 'sunset' })}>Sunset</button>
        <button className={s.mode === 'ghost' ? 'on ghost' : ''} onClick={() => s.set({ mode: 'ghost' })}>Ghost</button>
      </div>
      <div className="label">Camera</div>
      <div className="chips">
        {VIEWS.map((v) => (
          <button key={v.id} className={s.view === v.id ? 'on' : ''} onClick={() => s.set({ view: v.id, autoOrbit: false })}>
            {v.label}
          </button>
        ))}
      </div>
      <label className="row">
        <span>Auto Orbit</span>
        <button
          className={'toggle ' + (s.autoOrbit ? 'on' : '')}
          aria-label="Auto Orbit"
          aria-pressed={s.autoOrbit}
          onClick={() => s.set(s.autoOrbit ? { autoOrbit: false } : { autoOrbit: true, view: 'free' })}
        />
      </label>
      <Slider label="Wind" k="wind" max={2} />
      <Slider label="Waves" k="wave" max={2} />
      <Slider label="Speed" k="speed" max={2} />
      <div className="label">Quality</div>
      <div className="seg small">
        {(['low', 'medium', 'high'] as Quality[]).map((q) => (
          <button key={q} className={s.quality === q ? 'on' : ''} onClick={() => s.set({ quality: q })}>
            {q}
          </button>
        ))}
      </div>
      <button className="hide" onClick={() => s.set({ hideUI: true })}>Hide UI · H</button>
    </div>
  )
}
