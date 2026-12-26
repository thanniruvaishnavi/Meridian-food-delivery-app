import { useState, useEffect, useCallback } from 'react'
import { orderAPI } from '../api/client'
import { Order, WSMessage } from '../types'
import { useWebSocket } from './useWebSocket'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

export function useOrders(initialFetch = true) {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(false)
  const { token } = useAuth()

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true)
      const { data } = await orderAPI.list()
      setOrders(data)
    } catch (err) {
      console.error('Failed to fetch orders', err)
      toast.error('Failed to load orders')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (initialFetch) {
      fetchOrders()
    }
  }, [initialFetch, fetchOrders])

  const handleWSMessage = useCallback((msg: WSMessage) => {
    if (msg.event === 'order_created') {
      setOrders(prev => [msg.data, ...prev])
      toast.success('New order received!')
    } else if (msg.event === 'order_updated') {
      setOrders(prev => prev.map(o => o.id === msg.data.id ? msg.data : o))
      if (msg.data.status) {
        toast(`Order status updated to ${msg.data.status}`)
      }
    }
  }, [])

  useWebSocket(token, handleWSMessage)

  return { orders, setOrders, loading, fetchOrders }
}
