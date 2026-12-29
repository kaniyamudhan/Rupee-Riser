export interface Slice {
  id?: string
  label: string
  value: number
  color: string
}

export function Donut({ selected,select,data, size = 180, thickness = 26 }: { selected?:string; select?:(id:string)=>void; data: Slice[]; size?: number; thickness?: number }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  const radius = (size - thickness) / 2 - (select ? 3 : 0)
  const cx = size / 2
  const cy = size / 2
  const circumference = 2 * Math.PI * radius
  let offset = 0

  if (total <= 0) {
    return (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={cx} cy={cy} r={radius} fill="none" stroke="var(--bg-elev-2)" strokeWidth={thickness} />
      </svg>
    )
  }

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <g transform={`rotate(-90 ${cx} ${cy})`}>
        {data.map((d) => {
          const frac = d.value / total
          const dash = frac * circumference
          const el = (
            <circle
              key={d.id||d.label} onClick={()=>select?.(d.id||'')} style={{opacity:selected&&selected!==d.id?.toString()?0.45:1,transition:"opacity .2s, stroke-width .2s",cursor:select?'pointer':undefined}}
              cx={cx}
              cy={cy}
              r={radius}
              fill="none"
              stroke={d.color}
              strokeWidth={selected===d.id&&selected?thickness+4:thickness}
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-offset}
              strokeLinecap="butt"
            />
          )
          offset += dash
          return el
        })}
      </g>
    </svg>
  )
}

export function Bars({ data, color = 'var(--primary)' }: { data: Array<{ label: string; value: number }>; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 150, padding: '4px 0' }}>
      {data.map((d) => (
        <div key={d.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
          <div
            title={String(d.value)}
            style={{
              width: '100%',
              maxWidth: 34,
              height: `${Math.max(2, (d.value / max) * 100)}%`,
              background: color,
              borderRadius: '6px 6px 2px 2px',
              minHeight: 2
            }}
          />
          <span style={{ fontSize: 10, color: 'var(--text-dim)' }}>{d.label}</span>
        </div>
      ))}
    </div>
  )
}

export function TrendLine({ points, color = 'var(--primary-2)' }: { points: number[]; color?: string }) {
  const w = 300
  const h = 120
  const pad = 8
  if (points.length === 0) return null
  const min = Math.min(0, ...points)
  const max = Math.max(1, ...points)
  const range = max - min || 1
  const stepX = points.length > 1 ? (w - pad * 2) / (points.length - 1) : 0
  const coords = points.map((v, i) => {
    const x = pad + i * stepX
    const y = h - pad - ((v - min) / range) * (h - pad * 2)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  const zeroY = h - pad - ((0 - min) / range) * (h - pad * 2)
  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <line x1={pad} x2={w - pad} y1={zeroY} y2={zeroY} stroke="var(--border)" strokeDasharray="3 3" strokeWidth={1} />
      <polyline points={coords.join(' ')} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}
