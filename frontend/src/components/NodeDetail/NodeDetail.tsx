import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { ArrowLeft } from 'lucide-react'
import { NodeState, HistoryPoint, DECISION_LABEL, CROP_LABEL, STATUS_COLOR, cropColor, formatTime } from '../../types'

interface Props { node: NodeState; history: HistoryPoint[]; onBack: () => void }

function Row({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex items-baseline justify-between py-2.5 border-b border-border last:border-0">
      <span className="text-sm text-ink3">{label}</span>
      <span className="text-sm font-mono font-semibold" style={{ color: color ?? '#09090b' }}>{value}</span>
    </div>
  )
}

const TT: React.CSSProperties = {
  background: '#18181b', border: '1px solid #3f3f46',
  borderRadius: 10, fontSize: 12, color: '#fafafa',
  boxShadow: '0 4px 20px rgba(0,0,0,0.18)',
}

export function NodeDetail({ node, history, onBack }: Props) {
  const color    = STATUS_COLOR[node.decision]
  const isUrgent = node.decision === 'RIEGO_URGENTE'

  const data = history.map(p => ({
    t: formatTime(p.timestamp),
    h: +p.humidity.toFixed(1),
    c: +p.temperature.toFixed(1),
    s: +(p.stress_index * 100).toFixed(1),
  }))

  return (
    <div className="p-6">
      <button onClick={onBack}
        className="flex items-center gap-2 text-sm text-ink3 hover:text-ink2 transition-colors duration-100 mb-6 group">
        <ArrowLeft size={14} className="transition-transform duration-100 group-hover:-translate-x-0.5" />
        Dashboard
      </button>

      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${isUrgent ? 'animate-pulse' : ''}`}
              style={{ background: color }} />
            <span className="text-sm font-bold" style={{ color }}>{DECISION_LABEL[node.decision]}</span>
          </div>
          <h2 className="text-2xl font-bold tracking-heading text-ink">{node.name}</h2>
        </div>
        <div className="text-right text-xs font-mono space-y-1">
          <div className="text-ink3">score <span className="font-semibold text-ink2">{node.score.toFixed(3)}</span></div>
          <div className="text-ink3">conf. <span className="font-semibold text-ink2">{node.confidence}%</span></div>
          <div className="text-ink3">proc. <span className="font-semibold text-ink2">{node.processing_time_ms}ms</span></div>
        </div>
      </div>

      {/* Data panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="card">
          <div className="label mb-4">Sensores terrestres</div>
          <Row label="Humedad suelo" value={`${node.humidity.toFixed(1)}%`}
            color={node.humidity < 20 ? '#dc2626' : node.humidity < 28 ? '#ea580c' : '#16a34a'} />
          <Row label="Temperatura" value={`${node.temperature.toFixed(1)} °C`}
            color={node.temperature > 38 ? '#dc2626' : node.temperature > 34 ? '#ea580c' : '#09090b'} />
          <Row label="Bomba" value={node.pump_status}
            color={node.pump_status === 'ON' ? '#16a34a' : '#52525b'} />
          <Row label="Válvula" value={node.valve_active ? 'Abierta' : 'Cerrada'}
            color={node.valve_active ? '#16a34a' : '#52525b'} />
          {node.drought_active && (
            <div className="mt-3 pt-3 text-xs font-semibold text-alt border-t border-border">
              Evento de sequía activo
            </div>
          )}
        </div>

        <div className="card">
          <div className="label mb-4">Dron · visión aérea</div>
          <Row label="Índice de estrés" value={node.drone.stress_index.toFixed(3)}
            color={cropColor(node.drone.crop_status)} />
          <Row label="Cobertura vegetal" value={`${node.drone.coverage_percent.toFixed(1)}%`} />
          <Row label="Estado cultivo" value={CROP_LABEL[node.drone.crop_status]}
            color={cropColor(node.drone.crop_status)} />
          <Row label="Último vuelo"
            value={node.drone.last_flyover ? formatTime(node.drone.last_flyover) : 'Pendiente'} />
          <div className="mt-3 pt-3 border-t border-border">
            <div className="flex justify-between text-xs mb-2">
              <span className="text-ink3">Sensores vs. visión</span>
              <span className="font-mono font-bold" style={{ color: '#6320ee' }}>
                {node.coincidence_percent}%
              </span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#e5e2ff' }}>
              <div className="h-full rounded-full transition-all duration-500"
                style={{ background: '#8075ff', width: `${node.coincidence_percent}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      {data.length > 2 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card">
            <div className="label mb-5">Humedad y temperatura</div>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="#f0eeff" vertical={false} />
                <XAxis dataKey="t" tick={{ fill: '#52525b', fontSize: 11 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis yAxisId="h" domain={[5, 50]} tick={{ fill: '#52525b', fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                <YAxis yAxisId="c" orientation="right" domain={[25, 45]} tick={{ fill: '#52525b', fontSize: 11 }} axisLine={false} tickLine={false} unit="°" />
                <Tooltip contentStyle={TT} labelStyle={{ color: '#a3a3a3' }} />
                <ReferenceLine yAxisId="h" y={20} stroke="#dc2626" strokeDasharray="3 3" strokeOpacity={0.4} />
                <Line yAxisId="h" type="monotone" dataKey="h" name="Humedad %" stroke="#6320ee" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: '#6320ee', strokeWidth: 0 }} />
                <Line yAxisId="c" type="monotone" dataKey="c" name="Temp °C" stroke="#ea580c" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: '#ea580c', strokeWidth: 0 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <div className="label mb-5">Índice de estrés hídrico (dron)</div>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="#f0eeff" vertical={false} />
                <XAxis dataKey="t" tick={{ fill: '#52525b', fontSize: 11 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis domain={[0, 100]} tick={{ fill: '#52525b', fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip contentStyle={TT} />
                <Line type="monotone" dataKey="s" name="Estrés %" stroke="#d97706" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: '#d97706', strokeWidth: 0 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 py-12 text-sm text-ink3">
          <div className="w-4 h-4 rounded-full border-2 border-border animate-spin"
            style={{ borderTopColor: '#8075ff' }} />
          Acumulando datos…
        </div>
      )}
    </div>
  )
}
