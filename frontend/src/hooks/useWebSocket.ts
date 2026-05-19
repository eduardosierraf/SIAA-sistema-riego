import { useState, useEffect, useCallback, useRef } from 'react'
import { WSMessage, NodeState, SystemMetrics, DroneInfo } from '../types'

const WS_URL = 'ws://localhost:8000/ws/stream'
const RECONNECT_DELAY = 3000

export function useWebSocket() {
  const [nodes,      setNodes]      = useState<NodeState[]>([])
  const [drones,     setDrones]     = useState<DroneInfo[]>([])
  const [metrics,    setMetrics]    = useState<SystemMetrics | null>(null)
  const [connected,  setConnected]  = useState(false)
  const [lastUpdate, setLastUpdate] = useState<string | null>(null)

  const wsRef      = useRef<WebSocket | null>(null)
  const timerRef   = useRef<ReturnType<typeof setTimeout>>()
  const mountedRef = useRef(true)

  const connect = useCallback(() => {
    if (!mountedRef.current) return
    if (wsRef.current?.readyState === WebSocket.OPEN) return

    const ws = new WebSocket(WS_URL)
    wsRef.current = ws

    ws.onopen = () => {
      if (!mountedRef.current) return
      setConnected(true)
      clearTimeout(timerRef.current)
    }

    ws.onmessage = (ev) => {
      if (!mountedRef.current) return
      try {
        const msg: WSMessage = JSON.parse(ev.data as string)
        if (msg.type === 'state_update') {
          setNodes(msg.nodes)
          if (msg.drones) setDrones(msg.drones)
          setMetrics(msg.metrics)
          setLastUpdate(msg.timestamp)
        }
      } catch { /* ignore parse errors */ }
    }

    ws.onclose = () => {
      if (!mountedRef.current) return
      setConnected(false)
      timerRef.current = setTimeout(connect, RECONNECT_DELAY)
    }

    ws.onerror = () => ws.close()
  }, [])

  useEffect(() => {
    mountedRef.current = true
    connect()
    return () => {
      mountedRef.current = false
      clearTimeout(timerRef.current)
      wsRef.current?.close()
    }
  }, [connect])

  return { nodes, drones, metrics, connected, lastUpdate }
}
