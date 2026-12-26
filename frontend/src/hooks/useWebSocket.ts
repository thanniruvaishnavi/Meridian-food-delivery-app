import { useEffect, useRef, useState, useCallback } from 'react'
import { WSMessage } from '../types'

export function useWebSocket(token: string | null, onMessage?: (msg: WSMessage) => void) {
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimer = useRef<NodeJS.Timeout>()
  const pingIntervalRef = useRef<NodeJS.Timeout>()
  const [isConnected, setIsConnected] = useState(false)
  const isMountedRef = useRef(true)

  // Keep latest onMessage callback in a ref so changes never recreate the socket
  const onMessageRef = useRef(onMessage)
  useEffect(() => {
    onMessageRef.current = onMessage
  }, [onMessage])

  const cleanup = useCallback(() => {
    if (reconnectTimer.current) {
      clearTimeout(reconnectTimer.current)
      reconnectTimer.current = undefined
    }
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current)
      pingIntervalRef.current = undefined
    }
    if (wsRef.current) {
      wsRef.current.onclose = null
      wsRef.current.onerror = null
      wsRef.current.onopen = null
      wsRef.current.onmessage = null
      wsRef.current.close()
      wsRef.current = null
    }
  }, [])

  const connect = useCallback(() => {
    if (!token || !isMountedRef.current) return

    // If already connected or connecting, do not open another
    if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
      return
    }

    cleanup()

    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      const WS_BASE = `${protocol}//${window.location.host}`
      const ws = new WebSocket(`${WS_BASE}/ws/${token}`)
      wsRef.current = ws

      ws.onopen = () => {
        if (!isMountedRef.current) return
        setIsConnected(true)

        // Ping every 30s to keep alive
        pingIntervalRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send('ping')
          }
        }, 30000)
      }

      ws.onmessage = (e) => {
        if (!isMountedRef.current) return
        try {
          if (e.data === 'pong') return
          const parsed = JSON.parse(e.data)
          onMessageRef.current?.(parsed)
        } catch (err) {
          console.error("Failed to parse websocket message", err)
        }
      }

      ws.onerror = () => {
        if (!isMountedRef.current) return
        setIsConnected(false)
      }

      ws.onclose = () => {
        if (!isMountedRef.current) return
        setIsConnected(false)
        if (pingIntervalRef.current) {
          clearInterval(pingIntervalRef.current)
          pingIntervalRef.current = undefined
        }
        // Debounced reconnect attempt
        if (!reconnectTimer.current) {
          reconnectTimer.current = setTimeout(() => {
            reconnectTimer.current = undefined
            if (isMountedRef.current) {
              connect()
            }
          }, 5000)
        }
      }
    } catch (err) {
      console.error("WebSocket connection error:", err)
      setIsConnected(false)
    }
  }, [token, cleanup])

  useEffect(() => {
    isMountedRef.current = true
    connect()

    return () => {
      isMountedRef.current = false
      cleanup()
    }
  }, [connect, cleanup])

  return { isConnected }
}
