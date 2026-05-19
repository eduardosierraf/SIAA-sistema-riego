export type DecisionType = 'IDLE' | 'RIEGO_LEVE' | 'RIEGO_NORMAL' | 'RIEGO_URGENTE'
export type CropStatus   = 'SALUDABLE' | 'ESTRES_LEVE' | 'ESTRES_MODERADO' | 'ESTRES_SEVERO'
export type PumpStatus   = 'ON' | 'OFF' | 'STANDBY'

export interface DroneData {
  stress_index:      number
  coverage_percent:  number
  crop_status:       CropStatus
  last_flyover:      string | null
}

export interface NodeState {
  id: string; name: string; row: number; col: number
  humidity: number; temperature: number; drought_active: boolean
  drone: DroneData
  decision: DecisionType; score: number; duration_seg: number
  valve_active: boolean; pump_status: PumpStatus
  confidence: number; coincidence_percent: number
  processing_time_ms: number; timestamp: string
}

export interface HistoryPoint {
  humidity: number; temperature: number; stress_index: number; timestamp: string
}

export interface DecisionRecord {
  node_id: string; node_name: string; action: DecisionType; score: number
  timestamp: string; humidity: number; temperature: number
  stress_index: number; coverage_percent: number; duration_seg: number
  valve_active: boolean; confidence: number; processing_time_ms: number
}

export interface SystemMetrics {
  total_activations: number; water_saved_percent: number
  avg_processing_time_ms: number; avg_confidence: number
  decision_counts: Record<DecisionType, number>; total_cycles: number
}

export type DroneStatus = 'PATROLLING' | 'RETURNING' | 'CHARGING' | 'STANDBY'

export interface DroneInfo {
  drone_id:         string
  node_id:          string
  node_name:        string
  battery_percent:  number
  drone_status:     DroneStatus
  altitude_m:       number
  lat:              number
  lng:              number
  stress_index:     number
  coverage_percent: number
  crop_status:      CropStatus
  last_flyover:     string | null
}

export interface WSMessage {
  type: string; nodes: NodeState[]; drones: DroneInfo[];
  metrics: SystemMetrics; timestamp: string
}

export const DRONE_STATUS_LABEL: Record<DroneStatus, string> = {
  PATROLLING: 'Patrullando',
  RETURNING:  'Regresando',
  CHARGING:   'Cargando',
  STANDBY:    'En base',
}

export const DRONE_STATUS_COLOR: Record<DroneStatus, string> = {
  PATROLLING: '#6320ee',
  RETURNING:  '#8075ff',
  CHARGING:   '#d97706',
  STANDBY:    '#16a34a',
}

export const DECISION_LABEL: Record<DecisionType, string> = {
  IDLE:          'Sin riego',
  RIEGO_LEVE:    'Riego leve',
  RIEGO_NORMAL:  'Riego normal',
  RIEGO_URGENTE: 'Riego urgente',
}

export const CROP_LABEL: Record<CropStatus, string> = {
  SALUDABLE:       'Saludable',
  ESTRES_LEVE:     'Estrés leve',
  ESTRES_MODERADO: 'Estrés moderado',
  ESTRES_SEVERO:   'Estrés severo',
}

export const STATUS_COLOR: Record<DecisionType, string> = {
  IDLE:          '#16a34a',  // green-600 — proper contrast on white
  RIEGO_LEVE:    '#d97706',
  RIEGO_NORMAL:  '#ea580c',
  RIEGO_URGENTE: '#dc2626',
}

export const TINT_CLASS: Record<DecisionType, string> = {
  IDLE:          'tint-idle',
  RIEGO_LEVE:    'tint-caution',
  RIEGO_NORMAL:  'tint-warning',
  RIEGO_URGENTE: 'tint-danger',
}

export const STATUS_DOT: Record<DecisionType, string> = {
  IDLE:          'bg-sage',
  RIEGO_LEVE:    'bg-caution',
  RIEGO_NORMAL:  'bg-warning',
  RIEGO_URGENTE: 'bg-danger',
}

export function cropColor(s: CropStatus): string {
  return {
    SALUDABLE:       '#16a34a',
    ESTRES_LEVE:     '#d97706',
    ESTRES_MODERADO: '#ea580c',
    ESTRES_SEVERO:   '#dc2626',
  }[s]
}

export function formatDuration(sec: number): string {
  if (!sec) return '—'
  const m = Math.floor(sec / 60), s = sec % 60
  return m ? (s ? `${m}m ${s}s` : `${m}m`) : `${s}s`
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}
