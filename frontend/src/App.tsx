import { useState, useEffect } from 'react'
import { useWebSocket } from './hooks/useWebSocket'
import { NodeState, HistoryPoint, DecisionRecord, SystemMetrics, DECISION_LABEL, STATUS_COLOR, CROP_LABEL, cropColor } from './types'
import { NodeCard }    from './components/Dashboard/NodeCard'
import { NodeDetail }  from './components/NodeDetail/NodeDetail'
import { DecisionLog } from './components/DecisionLog/DecisionLog'
import { MetricsView } from './components/Metrics/MetricsView'
import { DroneFleet }  from './components/DroneFleet/DroneFleet'
import { LayoutDashboard, ClipboardList, BarChart3, Droplets, Wifi, WifiOff, CheckCircle2, AlertTriangle, PlaneTakeoff } from 'lucide-react'

type View = 'dashboard' | 'node-detail' | 'decisions' | 'metrics' | 'drones'
const MAX_HISTORY = 120, MAX_DECISIONS = 300

export default function App() {
  const { nodes, drones, metrics, connected, lastUpdate } = useWebSocket()
  const [view,           setView]           = useState<View>('dashboard')
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [nodeHistory,    setNodeHistory]    = useState<Record<string, HistoryPoint[]>>({})
  const [decisions,      setDecisions]      = useState<DecisionRecord[]>([])

  useEffect(() => {
    if (!nodes.length) return
    setNodeHistory(prev => {
      const next = { ...prev }
      for (const n of nodes) {
        const pt: HistoryPoint = {
          humidity: n.humidity, temperature: n.temperature,
          stress_index: n.drone.stress_index, timestamp: n.timestamp,
        }
        next[n.id] = [...(next[n.id] ?? []), pt].slice(-MAX_HISTORY)
      }
      return next
    })
    const fresh = nodes.filter(n => n.decision !== 'IDLE').map(n => ({
      node_id: n.id, node_name: n.name, action: n.decision, score: n.score,
      timestamp: n.timestamp, humidity: n.humidity, temperature: n.temperature,
      stress_index: n.drone.stress_index, coverage_percent: n.drone.coverage_percent,
      duration_seg: n.duration_seg, valve_active: n.valve_active,
      confidence: n.confidence, processing_time_ms: n.processing_time_ms,
    }))
    if (fresh.length) setDecisions(p => [...p, ...fresh].slice(-MAX_DECISIONS))
  }, [nodes])

  const selectedNode = nodes.find(n => n.id === selectedNodeId) ?? null
  const go = (v: View) => { setView(v); if (v !== 'node-detail') setSelectedNodeId(null) }
  const handleSelect = (id: string) => { setSelectedNodeId(id); setView('node-detail') }
  const urgentes = nodes.filter(n => n.decision === 'RIEGO_URGENTE').length

  return (
    <div className="flex h-screen overflow-hidden bg-canvas">

      {/* ── Sidebar ── */}
      <aside className="w-52 shrink-0 flex flex-col" style={{ background: '#6320ee' }}>
        <div className="px-5 pt-6 pb-6" style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: '#c3f73a' }}>
              <Droplets size={14} style={{ color: '#6320ee' }} />
            </div>
            <span className="text-sm font-bold text-white tracking-tight">SIAA</span>
          </div>
          <div className="text-2xs mt-1 pl-0.5 uppercase tracking-label"
            style={{ color: 'rgba(255,255,255,0.5)' }}>
            Riego autónomo
          </div>
        </div>

        <nav className="flex-1 px-3 pt-4 space-y-0.5">
          <NavBtn icon={<LayoutDashboard size={15}/>} label="Dashboard"
            active={view === 'dashboard' || view === 'node-detail'}
            onClick={() => go('dashboard')}
            alert={urgentes > 0 ? urgentes : undefined} />
          <NavBtn icon={<ClipboardList size={15}/>} label="Decisiones"
            active={view === 'decisions'} onClick={() => go('decisions')}
            count={decisions.length} />
          <NavBtn icon={<BarChart3 size={15}/>} label="Métricas"
            active={view === 'metrics'} onClick={() => go('metrics')} />
          <NavBtn icon={<PlaneTakeoff size={15}/>} label="Drones"
            active={view === 'drones'} onClick={() => go('drones')}
            count={drones.length} />
        </nav>

        <div className="px-4 py-5" style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ background: connected ? '#c3f73a' : '#f87171',
                boxShadow: connected ? '0 0 6px #c3f73a' : 'none' }} />
            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.55)' }}>
              {connected
                ? (lastUpdate ? new Date(lastUpdate).toLocaleTimeString('es-CO') : 'activo')
                : 'sin conexión'}
            </span>
          </div>
          <p className="text-2xs leading-relaxed" style={{ color: 'rgba(255,255,255,0.35)' }}>
            Univ. La Guajira<br/>Ing. Sistemas
          </p>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="flex-1 overflow-auto bg-canvas">
        {view === 'dashboard' && (
          <BentoDashboard
            nodes={nodes} metrics={metrics}
            connected={connected} lastUpdate={lastUpdate}
            urgentes={urgentes} onSelect={handleSelect}
          />
        )}
        {view === 'node-detail' && selectedNode && (
          <NodeDetail node={selectedNode}
            history={nodeHistory[selectedNode.id] ?? []}
            onBack={() => go('dashboard')} />
        )}
        {view === 'decisions' && <DecisionLog decisions={decisions} />}
        {view === 'metrics'   && <MetricsView metrics={metrics} />}
        {view === 'drones'    && <DroneFleet drones={drones} />}
      </main>
    </div>
  )
}

// ── Bento Dashboard ───────────────────────────────────────────────────────────

function BentoDashboard({ nodes, metrics, connected, lastUpdate, urgentes, onSelect }: {
  nodes: NodeState[]; metrics: SystemMetrics | null
  connected: boolean; lastUpdate: string | null
  urgentes: number; onSelect: (id: string) => void
}) {
  const avgHum = nodes.length ? nodes.reduce((s, n) => s + n.humidity, 0) / nodes.length : null
  const active = nodes.filter(n => n.decision !== 'IDLE').length
  const humColor = !avgHum ? '#09090b'
    : avgHum < 20 ? '#dc2626' : avgHum < 30 ? '#ea580c' : '#16a34a'

  const avgStress   = nodes.length ? nodes.reduce((s, n) => s + n.drone.stress_index, 0) / nodes.length : null
  const avgCoverage = nodes.length ? nodes.reduce((s, n) => s + n.drone.coverage_percent, 0) / nodes.length : null
  const stressColor = !avgStress ? '#09090b'
    : avgStress < 0.25 ? '#16a34a' : avgStress < 0.5 ? '#d97706' : avgStress < 0.75 ? '#ea580c' : '#dc2626'

  const date = new Date().toLocaleDateString('es-CO', {
    weekday: 'short', day: 'numeric', month: 'long',
  })

  return (
    <div className="p-5 flex flex-col gap-4 h-full">

      {/* ── Bento grid: 2fr + 4×1fr, 2 rows ── */}
      <div className="grid gap-4" style={{
        gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr',
        gridTemplateRows: 'auto auto',
      }}>

        {/* Hero — grape, spans 2 rows */}
        <div className="rounded-2xl p-6 flex flex-col justify-between"
          style={{ gridColumn: '1', gridRow: '1 / 3', background: '#6320ee', minHeight: 230 }}>
          <div>
            <div className="text-xs uppercase tracking-label mb-4"
              style={{ color: 'rgba(255,255,255,0.5)' }}>
              {date}
            </div>
            <div className="text-3xl font-bold text-white leading-tight tracking-heading">
              Campo<br/>La Guajira
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2">
              {connected
                ? <Wifi size={13} style={{ color: '#c3f73a' }}/>
                : <WifiOff size={13} color="#f87171"/>}
              <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.7)' }}>
                {connected
                  ? (lastUpdate ? new Date(lastUpdate).toLocaleTimeString('es-CO') : 'Conectado')
                  : 'Sin conexión'}
              </span>
            </div>
            <div className="text-sm font-semibold" style={{ color: 'rgba(255,255,255,0.5)' }}>
              {nodes.length} parcelas · {active} en riego
            </div>
          </div>
        </div>

        {/* KPI 1 — Humedad */}
        <KPICard value={avgHum != null ? avgHum.toFixed(1) : '—'} unit="%"
          label="Humedad promedio" color={humColor} />

        {/* KPI 2 — Zonas */}
        <KPICard value={nodes.length ? `${active}/${nodes.length}` : '—'}
          label="Zonas en riego" color={active > 0 ? '#ea580c' : '#16a34a'} />

        {/* KPI 3 — Ahorro */}
        <KPICard
          value={metrics ? String(metrics.water_saved_percent) : '—'} unit="%"
          label="Agua ahorrada"
          color={metrics ? (metrics.water_saved_percent > 60 ? '#6320ee' : '#d97706') : '#09090b'} />

        {/* KPI 4 — Confianza */}
        <KPICard
          value={metrics ? String(metrics.avg_confidence) : '—'} unit="%"
          label="Confianza media" color="#8075ff" />

        {/* Drone card — spans cols 2–5, row 2 */}
        <div className="rounded-2xl p-5" style={{ gridColumn: '2 / 6', background: '#f5f3ff' }}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-ink">Dron · Visión Aérea</span>
              {urgentes > 0
                ? <AlertTriangle size={14} color="#dc2626"/>
                : <CheckCircle2 size={14} color="#16a34a"/>}
            </div>
            <span className="text-xs text-ink3">
              {nodes[0]?.drone.last_flyover
                ? `Vuelo: ${new Date(nodes[0].drone.last_flyover).toLocaleTimeString('es-CO')}`
                : 'Vuelo pendiente'}
            </span>
          </div>

          <div className="grid gap-4" style={{ gridTemplateColumns: '1fr 1fr 3fr' }}>
            {/* Avg stress */}
            <div>
              <div className="text-xs font-medium text-ink2 mb-1">Estrés medio (NDVI)</div>
              <div className="font-mono font-bold" style={{ fontSize: '2rem', letterSpacing: '-0.03em', color: stressColor }}>
                {avgStress != null ? avgStress.toFixed(2) : '—'}
              </div>
            </div>

            {/* Avg coverage */}
            <div>
              <div className="text-xs font-medium text-ink2 mb-1">Cobertura vegetal</div>
              <div className="font-mono font-bold" style={{ fontSize: '2rem', letterSpacing: '-0.03em', color: '#6320ee' }}>
                {avgCoverage != null ? avgCoverage.toFixed(0) : '—'}
                <span className="text-base font-normal text-ink3 ml-0.5">%</span>
              </div>
            </div>

            {/* Per-node stress bars */}
            <div>
              <div className="text-xs font-medium text-ink2 mb-2">Estado por parcela</div>
              <div className="space-y-1.5">
                {nodes.map(n => {
                  const pct   = Math.round(n.drone.stress_index * 100)
                  const col   = cropColor(n.drone.crop_status)
                  const label = CROP_LABEL[n.drone.crop_status]
                  return (
                    <div key={n.id} className="flex items-center gap-3">
                      <span className="text-xs text-ink2 font-medium w-28 truncate shrink-0">
                        {n.name.replace('Parcela ', '')}
                      </span>
                      <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: '#e5e2ff' }}>
                        <div className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${pct}%`, background: col }} />
                      </div>
                      <span className="text-xs font-mono font-semibold w-10 text-right shrink-0"
                        style={{ color: col }}>{pct}%</span>
                      <span className="text-xs text-ink3 w-28 shrink-0">{label}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Nodes ── */}
      <div className="flex-1">
        <div className="text-xs font-semibold text-ink2 uppercase tracking-label mb-3">Parcelas</div>
        {nodes.length === 0 ? (
          <div className="flex items-center gap-3 py-12 text-sm text-ink3">
            <div className="w-4 h-4 rounded-full border-2 border-border animate-spin"
              style={{ borderTopColor: '#8075ff' }}/>
            Conectando…
          </div>
        ) : (
          <div className="grid gap-4"
            style={{ gridTemplateColumns: `repeat(${nodes.length}, 1fr)` }}>
            {nodes.map(n => <NodeCard key={n.id} node={n} onSelect={onSelect} />)}
          </div>
        )}
      </div>

    </div>
  )
}

// ── KPI Card ──────────────────────────────────────────────────────────────────

function KPICard({ value, unit, label, color }: {
  value: string; unit?: string; label: string; color: string
}) {
  return (
    <div className="card flex flex-col justify-between" style={{ minHeight: 100 }}>
      <div className="text-xs font-semibold text-ink2">{label}</div>
      <div className="flex items-baseline gap-1 mt-3">
        <span className="font-mono font-bold leading-none"
          style={{ fontSize: '2.2rem', letterSpacing: '-0.04em', color }}>
          {value}
        </span>
        {unit && <span className="text-sm font-mono text-ink3">{unit}</span>}
      </div>
    </div>
  )
}

// ── Nav button ────────────────────────────────────────────────────────────────

function NavBtn({ icon, label, active, onClick, count, alert }: {
  icon: React.ReactNode; label: string; active: boolean; onClick: () => void
  count?: number; alert?: number
}) {
  return (
    <button onClick={onClick}
      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-left transition-all duration-100 relative"
      style={active
        ? { background: 'rgba(255,255,255,0.15)', color: '#ffffff', fontWeight: 600 }
        : { color: 'rgba(255,255,255,0.6)', fontWeight: 500 }
      }
      onMouseEnter={e => { if (!active) {
        (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.08)'
        ;(e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.85)'
      }}}
      onMouseLeave={e => { if (!active) {
        (e.currentTarget as HTMLElement).style.background = 'transparent'
        ;(e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.6)'
      }}}
    >
      {active && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full"
          style={{ background: '#c3f73a' }} />
      )}
      <span className="shrink-0">{icon}</span>
      <span className="flex-1">{label}</span>
      {alert !== undefined && (
        <span className="text-2xs font-mono font-bold px-1.5 py-0.5 rounded-md"
          style={{ background: 'rgba(220,38,38,0.25)', color: '#fca5a5' }}>
          {alert}
        </span>
      )}
      {!alert && count !== undefined && count > 0 && (
        <span className="text-2xs font-mono" style={{ color: 'rgba(255,255,255,0.35)' }}>
          {count > 99 ? '99+' : count}
        </span>
      )}
    </button>
  )
}
