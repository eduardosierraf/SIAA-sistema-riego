import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { SystemMetrics, DECISION_LABEL, DecisionType } from '../../types'

interface Props { metrics: SystemMetrics | null }

const BAR_COLORS: Record<DecisionType, string> = {
  IDLE: '#16a34a', RIEGO_LEVE: '#d97706', RIEGO_NORMAL: '#ea580c', RIEGO_URGENTE: '#dc2626',
}

const TT: React.CSSProperties = {
  background: '#18181b', border: '1px solid #3f3f46',
  borderRadius: 10, fontSize: 12, color: '#fafafa',
  boxShadow: '0 4px 20px rgba(0,0,0,0.18)',
}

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
        {unit && <span className="text-base font-mono text-ink3">{unit}</span>}
      </div>
      <div className="text-xs text-ink3 uppercase tracking-label">{label}</div>
    </div>
  )
}

export function MetricsView({ metrics }: Props) {
  if (!metrics) {
    return (
      <div className="p-6 flex items-center gap-3 text-sm text-ink3">
        <div className="w-4 h-4 rounded-full border-2 border-border animate-spin"
          style={{ borderTopColor: '#8075ff' }}/>
        Acumulando métricas…
      </div>
    )
  }

  const barData = (Object.entries(metrics.decision_counts) as [DecisionType, number][]).map(
    ([action, count]) => ({ label: DECISION_LABEL[action], count, key: action })
  )

  const saved = metrics.water_saved_percent
  const savedAccent = saved > 60 ? '#6320ee' : saved > 30 ? '#d97706' : '#ea580c'

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-xl font-bold tracking-heading text-ink">Métricas</h2>
        <p className="text-sm text-ink3 mt-0.5">
          <span className="font-mono font-semibold text-ink2">{metrics.total_cycles}</span> ciclos ejecutados
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KPI value={String(metrics.total_activations)} label="Activaciones" accent="#ea580c" />
        <KPI value={String(metrics.water_saved_percent)} unit="%" label="Agua ahorrada" accent={savedAccent} />
        <KPI value={String(metrics.avg_processing_time_ms)} unit="ms" label="Tiempo decisión" accent="#8075ff" />
        <KPI value={String(metrics.avg_confidence)} unit="%" label="Confianza media" accent="#16a34a" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <div className="label mb-5">Distribución de decisiones</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={barData} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="4 4" stroke="#f0eeff" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: '#52525b', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#52525b', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TT} cursor={{ fill: 'rgba(128,117,255,0.05)' }} />
              <Bar dataKey="count" name="Ciclos" radius={[4, 4, 0, 0]} maxBarSize={52}>
                {barData.map(e => <Cell key={e.key} fill={BAR_COLORS[e.key]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card flex flex-col justify-between">
          <div className="label mb-4">Resumen de eficiencia</div>
          <div className="flex-1 flex flex-col justify-center gap-6">
            <div>
              <div className="text-xs text-ink3 mb-2">Agua ahorrada vs. riego fijo (1h/ciclo)</div>
              <div className="flex items-end gap-2 mb-2">
                <span className="font-mono font-bold text-ink"
                  style={{ fontSize: '3rem', letterSpacing: '-0.04em', color: savedAccent }}>
                  {metrics.water_saved_percent}
                </span>
                <span className="text-xl font-mono text-ink3 mb-2">%</span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: '#e5e2ff' }}>
                <div className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${metrics.water_saved_percent}%`, background: savedAccent }} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="text-center p-3 rounded-xl" style={{ background: '#f5f3ff' }}>
                <div className="font-mono font-bold text-ink text-lg">{metrics.avg_processing_time_ms}</div>
                <div className="text-2xs text-ink3 uppercase tracking-label mt-0.5">ms / decisión</div>
              </div>
              <div className="text-center p-3 rounded-xl" style={{ background: '#f5f3ff' }}>
                <div className="font-mono font-bold text-lg" style={{ color: '#16a34a' }}>{metrics.avg_confidence}%</div>
                <div className="text-2xs text-ink3 uppercase tracking-label mt-0.5">confianza</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
