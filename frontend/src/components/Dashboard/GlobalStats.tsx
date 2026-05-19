import { NodeState, SystemMetrics } from '../../types'

interface Props { nodes: NodeState[]; metrics: SystemMetrics | null }

function KPI({ value, unit, label, accent: _ }: {
  value: string; unit?: string; label: string; accent: string
}) {
  return (
    <div className="card">
      <div className="flex items-baseline gap-1 mb-1.5">
        <span className="font-mono font-bold text-ink leading-none"
          style={{ fontSize: '2.1rem', letterSpacing: '-0.03em' }}>
          {value}
        </span>
        {unit && <span className="text-base text-ink3 font-mono">{unit}</span>}
      </div>
      <div className="text-xs text-ink3 uppercase tracking-label">{label}</div>
    </div>
  )
}

export function GlobalStats({ nodes, metrics }: Props) {
  const avgHum = nodes.length
    ? (nodes.reduce((s, n) => s + n.humidity, 0) / nodes.length).toFixed(1) : '—'
  const active = nodes.filter(n => n.decision !== 'IDLE').length

  const humAccent = parseFloat(avgHum) < 20 ? '#dc2626'
                  : parseFloat(avgHum) < 30 ? '#ea580c'
                  : '#16a34a'

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <KPI value={avgHum}   unit="%" label="Humedad promedio" accent={humAccent} />
      <KPI value={`${active}/${nodes.length}`} label="Zonas en riego"
        accent={active > 0 ? '#ea580c' : '#16a34a'} />
      <KPI value={metrics ? String(metrics.water_saved_percent) : '—'} unit="%"
        label="Agua ahorrada" accent="#c3f73a" />
      <KPI value={metrics ? String(metrics.avg_processing_time_ms) : '—'} unit="ms"
        label="Tiempo decisión" accent="#8075ff" />
    </div>
  )
}
