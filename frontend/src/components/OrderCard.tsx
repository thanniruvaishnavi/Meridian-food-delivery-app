import React, { useState } from 'react'
import { Order, UserRole, OrderTrackingInfo } from '../types'
import { orderAPI } from '../api/client'
import toast from 'react-hot-toast'
import OrderTracker from './OrderTracker'
import DeliveryTrackingMap from './DeliveryTrackingMap'
import { Clock, MapPin, Receipt, Navigation, ChevronDown, ChevronUp } from 'lucide-react'

interface OrderCardProps {
  order: Order
  role: UserRole
  onAction: () => void
}

const OrderCard: React.FC<OrderCardProps> = ({ order, role, onAction }) => {
  const [showTracking, setShowTracking] = useState(false)
  const [trackingData, setTrackingData] = useState<OrderTrackingInfo | null>(null)
  const [loadingTracking, setLoadingTracking] = useState(false)
  
  const handleAction = async (action: string) => {
    try {
      if (action === 'confirm') await orderAPI.confirm(order.id)
      else if (action === 'startPreparing') await orderAPI.startPreparing(order.id)
      else if (action === 'markReady') await orderAPI.markReady(order.id)
      else if (action === 'accept') await orderAPI.accept(order.id)
      else if (action === 'reject') await orderAPI.reject(order.id)
      else if (action === 'pickup') await orderAPI.pickup(order.id)
      else if (action === 'deliver') await orderAPI.deliver(order.id)
      else if (action === 'cancel') await orderAPI.cancel(order.id)
      
      toast.success('Order updated successfully')
      onAction() // trigger refresh
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Action failed')
    }
  }

  const toggleTracking = async () => {
    if (!showTracking && !trackingData) {
      setLoadingTracking(true)
      try {
        const { data } = await orderAPI.getTracking(order.id)
        setTrackingData(data)
      } catch (err) {
        toast.error('Failed to load tracking data')
      } finally {
        setLoadingTracking(false)
      }
    }
    setShowTracking(prev => !prev)
  }

  const timeSince = (dateString: string) => {
    const min = Math.floor((new Date().getTime() - new Date(dateString).getTime()) / 60000)
    if (min < 60) return `${min}m ago`
    return `${Math.floor(min/60)}h ${min%60}m ago`
  }

  return (
    <div className="glass-card p-6 flex flex-col gap-6">
      {/* Header */}
      <div className="flex justify-between items-start border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="font-mono text-sm text-slate-400">#{order.id.slice(0,8)}</span>
            <span className={`badge badge-${order.status}`}>{order.status.replace(/_/g, ' ')}</span>
            <span className={`badge text-xs px-2.5 py-0.5 rounded-full font-medium ${
              order.priority === 'urgent' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
              order.priority === 'high' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
              'bg-slate-700/40 text-slate-300'
            }`}>
              {order.priority === 'urgent' ? '🚀 Urgent' : order.priority === 'high' ? '⚡ High' : 'Standard'}
            </span>
          </div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <span>
              {order.restaurant?.name || (role === 'customer' ? 'Gourmet Kitchen' : role === 'restaurant_owner' ? `Customer: ${order.customer_id.slice(0,6)}...` : `Restaurant: ${order.restaurant_id.slice(0,6)}...`)}
            </span>
            {order.restaurant?.cuisine_type && (
              <span className="text-xs text-orange-400 font-semibold bg-orange-500/10 px-2 py-0.5 rounded-full border border-orange-500/20">
                {order.restaurant.cuisine_type}
              </span>
            )}
          </h3>
        </div>
        <div className="text-right">
          <div className="text-2xl font-black text-orange-400 font-mono">${Number(order.total_amount || 0).toFixed(2)}</div>
          <div className="text-xs text-slate-400 flex items-center justify-end gap-1"><Clock size={13} /> {timeSince(order.created_at)}</div>
          {order.estimated_delivery_time && order.status !== 'delivered' && (
            <div className="text-xs text-amber-300 font-medium flex items-center justify-end gap-1 mt-1 bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/20">
              <span>ETA:</span>
              <span className="font-mono text-white font-bold">
                {new Date(order.estimated_delivery_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Body: Timeline for Customer, Details for others */}
      {role === 'customer' ? (
        <div className="space-y-4">
          <OrderTracker status={order.status} estimatedDeliveryTime={order.estimated_delivery_time} />
          
          <div className="bg-slate-900/60 p-4 rounded-xl border border-white/5 flex flex-col sm:flex-row justify-between gap-4 text-xs">
            <div className="flex-1 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Receipt size={14} className="text-orange-400" />
                <span>Items Ordered ({order.items?.length || 0})</span>
              </div>
              <div className="space-y-1 pt-1">
                {order.items?.map((item, idx) => (
                  <div key={item.id || idx} className="flex justify-between items-center text-slate-300">
                    <span>
                      <span className="text-orange-400 font-bold mr-1.5">{item.quantity}x</span>
                      {item.menu_item?.name || 'Delicious Dish'}
                    </span>
                    <span className="font-mono text-slate-400">${Number(item.subtotal || item.unit_price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              {order.special_instructions && (
                <div className="text-orange-300 text-[11px] pt-1.5 border-t border-white/5 mt-2 flex items-start gap-1">
                  <span>💬</span>
                  <span className="truncate">{order.special_instructions}</span>
                </div>
              )}
            </div>

            <div className="sm:border-l border-white/10 sm:pl-4 sm:max-w-xs space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <MapPin size={14} className="text-emerald-400" />
                <span>Delivery Address</span>
              </div>
              <p className="text-slate-300 leading-relaxed pt-1">{order.delivery_address}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-300 bg-slate-900/60 p-4 rounded-xl border border-white/5">
          <div className="flex gap-2.5">
            <MapPin className="text-orange-400 shrink-0 mt-0.5" size={18} />
            <div>
              <div className="font-bold text-slate-400 text-xs uppercase mb-1">Delivery Address</div>
              <div className="text-white text-xs">{order.delivery_address}</div>
            </div>
          </div>
          <div className="flex gap-2.5">
            <Receipt className="text-orange-400 shrink-0 mt-0.5" size={18} />
            <div className="flex-1">
              <div className="font-bold text-slate-400 text-xs uppercase mb-1">Items ({order.items?.length || 0})</div>
              <div className="space-y-1">
                {order.items?.map(item => (
                  <div key={item.id} className="text-xs text-white flex justify-between">
                    <span>{item.quantity}x {item.menu_item?.name || `Item #${item.menu_item_id.slice(0, 6)}`}</span>
                    <span className="font-mono text-slate-400">${Number(item.subtotal || item.unit_price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              {order.special_instructions && (
                <div className="mt-2 text-orange-300 text-xs italic bg-orange-500/10 p-2 rounded-lg border border-orange-500/20">
                  Note: {order.special_instructions}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Expandable Live GPS Tracking Map */}
      {order.status !== 'cancelled' && order.status !== 'failed' && (
        <div className="border border-white/10 rounded-2xl overflow-hidden bg-slate-950/40">
          <button
            onClick={toggleTracking}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-white/5 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-orange-500/20 text-orange-400">
                <Navigation size={18} />
              </div>
              <div>
                <div className="font-bold text-sm text-white flex items-center gap-2">
                  <span>Live GPS Tracking</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 live-pulse"></span>
                </div>
                <div className="text-xs text-slate-400">
                  {showTracking ? 'Click to hide map' : 'View live partner location, route & telemetry'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-slate-400">
              <span className="text-xs font-semibold text-orange-400">
                {showTracking ? 'Hide Map' : 'Track on Map'}
              </span>
              {showTracking ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </div>
          </button>

          {showTracking && (
            <div className="p-4 pt-0 animate-fade-in">
              {loadingTracking ? (
                <div className="p-12 text-center text-slate-400">
                  <div className="w-10 h-10 border-2 border-orange-500/30 border-t-orange-500 rounded-full animate-spin mx-auto mb-3"></div>
                  <p className="text-xs">Fetching GPS Telemetry...</p>
                </div>
              ) : trackingData ? (
                <DeliveryTrackingMap
                  trackingData={trackingData}
                  isPartnerView={role === 'delivery_partner'}
                />
              ) : (
                <div className="p-6 text-center text-slate-500 text-xs">Tracking data unavailable.</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-2">
        {role === 'customer' && order.status === 'pending' && (
          <button onClick={() => handleAction('cancel')} className="btn-secondary text-red-400 hover:border-red-500 hover:bg-red-500/10">Cancel Order</button>
        )}
        
        {role === 'restaurant_owner' && (
          <>
            {order.status === 'pending' && <button onClick={() => handleAction('confirm')} className="btn-primary bg-blue-500 hover:shadow-blue-500/40">Confirm Order</button>}
            {order.status === 'confirmed' && <button onClick={() => handleAction('startPreparing')} className="btn-primary">Start Preparing</button>}
            {order.status === 'preparing' && <button onClick={() => handleAction('markReady')} className="btn-primary bg-green-500 hover:shadow-green-500/40">Mark Ready for Pickup</button>}
          </>
        )}

        {role === 'delivery_partner' && (
          <>
            {order.status === 'ready_for_pickup' && (
              <button onClick={() => handleAction('accept')} className="btn-primary bg-green-500">Accept Delivery</button>
            )}
            {order.status === 'assigned' && (
              <>
                <button onClick={() => handleAction('reject')} className="btn-secondary text-red-400">Decline</button>
                <button onClick={() => handleAction('pickup')} className="btn-primary bg-amber-500">Confirm Pickup</button>
              </>
            )}
            {order.status === 'picked_up' && (
              <button onClick={() => handleAction('deliver')} className="btn-primary bg-green-500 hover:shadow-green-500/40">Mark Delivered</button>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default OrderCard

