import { DroneInfo, DroneStatus, DRONE_STATUS_LABEL, DRONE_STATUS_COLOR, CROP_LABEL, cropColor, formatTime } from '../../types'
import { BatteryFull, BatteryMedium, BatteryLow, BatteryWarning, MapPin, Plane, Navigation } from 'lucide-react'

interface Props { drones: DroneInfo[] }

const STATUS_BG: Record<DroneStatus, string> = {
  PATROLLING: '#ede9fe',
  RETURNING:  '#f0eeff',
  CHARGING:   '#fffbeb',
  STANDBY:    '#f0fdf4',
}

function BatteryIcon({ pct }: { pct: number }) {
  const color = pct > 50 ? '#16a34a' : pct > 20 ? '#d97706' : '#dc2626'
  const size  = 16
  if (pct > 70) return <BatteryFull size={size} color={color} />
  if (pct > 30) return <BatteryMedium size={size} color={color} />
  if (pct > 15) return <BatteryLow size={size} color={color} />
  return <BatteryWarning size={size} color={color} />
}

function DroneCard({ drone }: { drone: DroneInfo }) {
  const statusColor = DRONE_STATUS_COLOR[drone.drone_status]
  const statusBg    = STATUS_BG[drone.drone_status]
  const batColor    = drone.battery_percent > 50 ? '#16a34a'
                    : drone.battery_percent > 20  ? '#d97706' : '#dc2626'
  const isFlying    = drone.drone_status === 'PATROLLING' || drone.drone_status === 'RETURNING'

  return (
    <div className="card flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className={`w-2 h-2 rounded-full ${drone.drone_status === 'PATROLLING' ? 'animate-pulse' : ''}`}
              style={{ background: statusColor }} />
            <span className="text-base font-bold text-ink">{drone.drone_id}</span>
          </div>
          <div className="text-xs font-medium text-ink2">{drone.node_name}</div>
        </div>
        <div className="px-2 py-1 rounded-lg text-xs font-bold"
          style={{ background: statusBg, color: statusColor }}>
          {DRONE_STATUS_LABEL[drone.drone_status]}
        </div>
      </div>

      {/* Battery */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5">
            <BatteryIcon pct={drone.battery_percent} />
            <span className="text-xs font-semibold text-ink2">Batería</span>
          </div>
          <span className="text-sm font-mono font-bold" style={{ color: batColor }}>
            {drone.battery_percent.toFixed(0)}%
          </span>
        </div>
        <div className="h-2 rounded-full overflow-hidden" style={{ background: '#e5e2ff' }}>
          <div className="h-full rounded-full transition-all duration-500"
            style={{ width: `${drone.battery_percent}%`, background: batColor }} />
        </div>
      </div>

      {/* Position & altitude */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl p-3" style={{ background: '#f5f3ff' }}>
          <div className="flex items-center gap-1.5 mb-1">
            <Plane size={12} color="#8075ff" />
            <span className="text-2xs font-semibold text-ink3 uppercase tracking-label">Altitud</span>
          </div>
          <div className="font-mono font-bold text-ink">
            {isFlying ? (
              <>{drone.altitude_m.toFixed(0)}<span className="text-xs font-normal text-ink3 ml-0.5">m</span></>
            ) : (
              <span className="text-ink3">En tierra</span>
            )}
          </div>
        </div>

        <div className="rounded-xl p-3" style={{ background: '#f5f3ff' }}>
          <div className="flex items-center gap-1.5 mb-1">
            <Navigation size={12} color="#8075ff" />
            <span className="text-2xs font-semibold text-ink3 uppercase tracking-label">Posición</span>
          </div>
          <div className="font-mono text-xs text-ink2 leading-tight">
            {drone.lat.toFixed(4)}°N<br/>{Math.abs(drone.lng).toFixed(4)}°O
          </div>
        </div>
      </div>

      {/* NDVI reading */}
      <div className="pt-3 border-t border-border">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-ink2">Último escaneo NDVI</span>
          {drone.last_flyover
            ? <span className="text-xs font-mono text-ink3">{formatTime(drone.last_flyover)}</span>
            : <span className="text-xs text-ink3">Pendiente</span>}
        </div>
        <div className="flex items-center gap-3">
          <div>
            <div className="text-2xs text-ink3 mb-0.5">Estrés</div>
            <div className="font-mono font-bold text-sm" style={{ color: cropColor(drone.crop_status) }}>
              {drone.stress_index.toFixed(2)}
            </div>
          </div>
          <div>
            <div className="text-2xs text-ink3 mb-0.5">Cobertura</div>
            <div className="font-mono font-bold text-sm text-ink">
              {drone.coverage_percent.toFixed(0)}%
            </div>
          </div>
          <div className="flex-1">
            <div className="text-2xs text-ink3 mb-0.5">Estado cultivo</div>
            <div className="text-xs font-semibold" style={{ color: cropColor(drone.crop_status) }}>
              {CROP_LABEL[drone.crop_status]}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function DroneFleet({ drones }: Props) {
  const patrolling = drones.filter(d => d.drone_status === 'PATROLLING').length
  const charging   = drones.filter(d => d.drone_status === 'CHARGING').length
  const returning  = drones.filter(d => d.drone_status === 'RETURNING').length
  const standby    = drones.filter(d => d.drone_status === 'STANDBY').length

  if (!drones.length) {
    return (
      <div className="p-6 flex items-center gap-3 text-sm text-ink3">
        <div className="w-4 h-4 rounded-full border-2 border-border animate-spin"
          style={{ borderTopColor: '#8075ff' }}/>
        Conectando con la flota…
      </div>
    )
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold tracking-heading text-ink">Flota de Drones</h2>
          <p className="text-sm text-ink3 mt-0.5">{drones.length} unidades · La Guajira</p>
        </div>
        {/* Fleet summary chips */}
        <div className="flex items-center gap-2">
          {patrolling > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold"
              style={{ background: '#ede9fe', color: '#6320ee' }}>
              <div className="w-1.5 h-1.5 rounded-full bg-grape animate-pulse"/>
              {patrolling} patrullando
            </div>
          )}
          {returning > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold"
              style={{ background: '#f0eeff', color: '#8075ff' }}>
              {returning} regresando
            </div>
          )}
          {charging > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold"
              style={{ background: '#fffbeb', color: '#d97706' }}>
              {charging} cargando
            </div>
          )}
          {standby > 0 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold"
              style={{ background: '#f0fdf4', color: '#16a34a' }}>
              {standby} en base
            </div>
          )}
        </div>
      </div>

      {/* Drone grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {drones.map(d => <DroneCard key={d.drone_id} drone={d} />)}
      </div>
    </div>
  )
}
