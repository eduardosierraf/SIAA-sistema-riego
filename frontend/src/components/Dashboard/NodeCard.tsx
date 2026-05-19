import { NodeState, DECISION_LABEL, STATUS_COLOR, TINT_CLASS } from '../../types'

interface Props { node: NodeState; onSelect: (id: string) => void }

export function NodeCard({ node, onSelect }: Props) {
  const statusColor = STATUS_COLOR[node.decision]
  const isUrgent    = node.decision === 'RIEGO_URGENTE'

  const stressPct = Math.round(node.drone.stress_index * 100)
  const barColor  = stressPct < 25 ? '#16a34a'
                  : stressPct < 50 ? '#d97706'
                  : stressPct < 75 ? '#ea580c'
                  : '#dc2626'

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(node.id)}
      onKeyDown={e => e.key === 'Enter' && onSelect(node.id)}
      className={`node-card ${TINT_CLASS[node.decision]}`}
    >
      {/* Status row */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full shrink-0 ${isUrgent ? 'animate-pulse' : ''}`}
            style={{ background: statusColor }} />
          <span className="text-xs font-bold" style={{ color: statusColor }}>
            {DECISION_LABEL[node.decision]}
          </span>
        </div>
        <span className="text-2xs font-mono font-semibold px-1.5 py-0.5 rounded-md"
          style={node.pump_status === 'ON'
            ? { background: '#e6f7eb', color: '#16a34a' }
            : { color: '#52525b' }
          }>
          {node.pump_status}
        </span>
      </div>

      {/* Node name */}
      <div className="text-sm font-semibold text-ink mb-4">{node.name}</div>

      {/* Big numbers */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <div>
          <div className="font-mono font-bold text-ink leading-none"
            style={{ fontSize: '1.85rem', letterSpacing: '-0.03em' }}>
            {node.humidity.toFixed(1)}
            <span className="text-sm font-normal text-ink3 ml-0.5">%</span>
          </div>
          <div className="text-2xs text-ink3 mt-1.5 uppercase tracking-label">Humedad</div>
        </div>
        <div>
          <div className="font-mono font-bold text-ink leading-none"
            style={{ fontSize: '1.85rem', letterSpacing: '-0.03em' }}>
            {node.temperature.toFixed(1)}
            <span className="text-sm font-normal text-ink3 ml-0.5">°C</span>
          </div>
          <div className="text-2xs text-ink3 mt-1.5 uppercase tracking-label">Temperatura</div>
        </div>
      </div>

      {/* Stress bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-2xs text-ink3 uppercase tracking-label">Estrés hídrico</span>
          <span className="text-2xs font-mono font-bold" style={{ color: barColor }}>{stressPct}%</span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#e5e2ff' }}>
          <div className="h-full rounded-full transition-all duration-700"
            style={{ width: `${stressPct}%`, background: barColor }} />
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-border">
        <span className="text-xs font-medium text-ink2">
          {node.drone.crop_status.replace(/_/g, ' ')}
        </span>
        <span className="text-2xs font-mono text-ink3">{node.confidence}% conf.</span>
      </div>
    </div>
  )
}
