import { useState, useMemo } from 'react'
import { DecisionRecord, DecisionType, DECISION_LABEL, STATUS_COLOR, formatTime, formatDuration } from '../../types'
import { Download } from 'lucide-react'

interface Props { decisions: DecisionRecord[] }
const ALL = 'ALL'
const ACTIONS: DecisionType[] = ['RIEGO_LEVE', 'RIEGO_NORMAL', 'RIEGO_URGENTE']

export function DecisionLog({ decisions }: Props) {
  const [nodeF,   setNodeF]   = useState(ALL)
  const [actionF, setActionF] = useState(ALL)

  const nodeIds  = useMemo(() => [...new Set(decisions.map(d => d.node_id))], [decisions])
  const filtered = useMemo(() =>
    [...decisions].reverse()
      .filter(d => nodeF   === ALL || d.node_id === nodeF)
      .filter(d => actionF === ALL || d.action  === actionF),
    [decisions, nodeF, actionF]
  )

  const handleExport = async () => {
    try {
      const blob = await (await fetch('/api/export/csv')).blob()
      const url  = URL.createObjectURL(blob)
      Object.assign(document.createElement('a'), { href: url, download: 'riego_log.csv' }).click()
      URL.revokeObjectURL(url)
    } catch { alert('Error al exportar CSV') }
  }

  const selStyle = {
    background: '#ffffff',
    border: '1px solid #e4e4e7',
    borderRadius: 10,
    padding: '6px 12px',
    fontSize: 13,
    color: '#3f3f46',
    fontWeight: 500,
    outline: 'none',
  } as React.CSSProperties

  return (
    <div className="p-6">
      <div className="flex items-baseline justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold tracking-heading text-ink">Decisiones</h2>
          <p className="text-sm text-ink3 mt-0.5">
            <span className="font-mono font-semibold text-ink2">{filtered.length}</span> registros
          </p>
        </div>
        <button onClick={handleExport}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-colors duration-100"
          style={{ background: '#f5f3ff', color: '#6320ee' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#ede9fe' }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#f5f3ff' }}>
          <Download size={13}/> Exportar CSV
        </button>
      </div>

      <div className="flex items-center gap-2 mb-5">
        <span className="text-xs text-ink3">Filtrar:</span>
        <select value={nodeF} onChange={e => setNodeF(e.target.value)} style={selStyle}>
          <option value={ALL}>Todos los nodos</option>
          {nodeIds.map(id => <option key={id} value={id}>{id.replace('_',' ')}</option>)}
        </select>
        <select value={actionF} onChange={e => setActionF(e.target.value)} style={selStyle}>
          <option value={ALL}>Todas las acciones</option>
          {ACTIONS.map(a => <option key={a} value={a}>{DECISION_LABEL[a]}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid #e4e4e7', background: '#faf9ff' }}>
                {['Hora','Nodo','Humedad','Temp','Estrés','Decisión','Duración','Conf.','Proc.'].map(h => (
                  <th key={h} className="px-4 py-3 text-left label whitespace-nowrap font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-10 text-center text-sm text-ink3">
                  Sin decisiones de riego todavía…
                </td></tr>
              ) : filtered.map((d, i) => (
                <tr key={i} className="transition-colors duration-75"
                  style={{ borderTop: '1px solid #e4e4e7' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#faf9ff' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent' }}>
                  <td className="px-4 py-2.5 font-mono text-xs text-ink3">{formatTime(d.timestamp)}</td>
                  <td className="px-4 py-2.5 font-semibold text-ink2 whitespace-nowrap">{d.node_name}</td>
                  <td className="px-4 py-2.5 font-mono font-bold" style={{ color: '#16a34a' }}>{d.humidity.toFixed(1)}%</td>
                  <td className="px-4 py-2.5 font-mono font-bold text-warning">{d.temperature.toFixed(1)}°</td>
                  <td className="px-4 py-2.5 font-mono font-bold text-caution">{d.stress_index.toFixed(2)}</td>
                  <td className="px-4 py-2.5 font-mono font-bold text-xs whitespace-nowrap"
                    style={{ color: STATUS_COLOR[d.action] }}>
                    {DECISION_LABEL[d.action]}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-ink2">{formatDuration(d.duration_seg)}</td>
                  <td className="px-4 py-2.5 font-mono text-ink2">{d.confidence}%</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-ink3">{d.processing_time_ms}ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
