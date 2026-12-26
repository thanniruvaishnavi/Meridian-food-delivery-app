import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Bell } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useWebSocket } from '../hooks/useWebSocket'
import { WSMessage } from '../types'

interface Notification {
  id: string
  title: string
  message: string
  time: string
  read: boolean
}

const Notifications: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const { token } = useAuth()
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleWSMessage = useCallback((msg: WSMessage) => {
    // Generate notification from WS events
    let title = 'Notification'
    let message = ''
    
    if (msg.event === 'order_created') {
      title = 'New Order'
      message = `Order #${msg.data.id?.slice(0,6)} has been placed.`
    } else if (msg.event === 'order_updated') {
      title = 'Order Update'
      message = `Order status updated to ${msg.data.status?.replace(/_/g, ' ')}`
    } else if (msg.event === 'ticket_update') {
      title = 'Support Ticket'
      message = `Ticket #${msg.data.id?.slice(0,6)} was updated.`
    } else {
      return // Don't notify for unknown events
    }

    setNotifications(prev => [{
      id: Date.now().toString(),
      title,
      message,
      time: new Date().toISOString(),
      read: false
    }, ...prev])
  }, [])

  useWebSocket(token, handleWSMessage)

  const unreadCount = notifications.filter(n => !n.read).length

  const markAllRead = () => {
    setNotifications(notifications.map(n => ({...n, read: true})))
    setIsOpen(false)
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-slate-400 hover:text-white transition-colors rounded-full hover:bg-white/5"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-slate-900 animate-pulse"></span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden animate-slide-up origin-top-right">
          <div className="p-4 border-b border-white/10 flex justify-between items-center bg-slate-800/50">
            <h3 className="font-bold">Notifications</h3>
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="text-xs text-orange-400 hover:text-orange-300">
                Mark all read
              </button>
            )}
          </div>
          
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                No new notifications
              </div>
            ) : (
              notifications.map(n => (
                <div key={n.id} className={`p-4 border-b border-white/5 hover:bg-white/5 transition-colors ${n.read ? 'opacity-60' : 'bg-white/[0.02]'}`}>
                  <div className="flex justify-between items-start mb-1">
                    <h4 className={`text-sm ${n.read ? 'font-medium text-slate-300' : 'font-bold text-white'}`}>{n.title}</h4>
                    <span className="text-[10px] text-slate-500">{new Date(n.time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                  </div>
                  <p className="text-xs text-slate-400">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default Notifications
