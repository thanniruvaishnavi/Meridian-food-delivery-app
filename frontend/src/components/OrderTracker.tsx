import React from 'react'
import { OrderStatus } from '../types'
import { Check, ChefHat, Bike, Package, CheckCircle2, Clock } from 'lucide-react'

interface OrderTrackerProps {
  status: OrderStatus
  estimatedDeliveryTime?: string
}

const OrderTracker: React.FC<OrderTrackerProps> = ({ status, estimatedDeliveryTime }) => {
  const steps = [
    { key: 'confirmed', label: 'Confirmed', icon: <Check size={16} /> },
    { key: 'preparing', label: 'Preparing', icon: <ChefHat size={16} /> },
    { key: 'picked_up', label: 'On the way', icon: <Bike size={16} /> },
    { key: 'delivered', label: 'Delivered', icon: <Package size={16} /> }
  ]

  // Map backend status to tracker index
  let currentIndex = -1
  if (status === 'confirmed') currentIndex = 0
  else if (status === 'preparing' || status === 'ready_for_pickup' || status === 'assigned') currentIndex = 1
  else if (status === 'picked_up') currentIndex = 2
  else if (status === 'delivered') currentIndex = 3

  if (status === 'cancelled' || status === 'failed') {
    return (
      <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 text-center">
        <div className="text-red-400 font-bold text-lg mb-1">Order {status}</div>
        <p className="text-slate-400 text-sm">Please contact support for assistance.</p>
      </div>
    )
  }

  return (
    <div className="py-2">
      {estimatedDeliveryTime && status !== 'delivered' && (
        <div className="flex items-center justify-between text-xs bg-orange-500/10 border border-orange-500/20 px-3 py-1.5 rounded-lg mb-4">
          <span className="flex items-center gap-1.5 text-orange-400 font-medium">
            <Clock size={13} />
            Target Delivery ETA (Assignment Engine)
          </span>
          <span className="font-mono text-white font-semibold">
            {new Date(estimatedDeliveryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      )}

      <div className="status-timeline">
        {steps.map((step, index) => {
          const isCompleted = index < currentIndex
          const isActive = index === currentIndex
          
          return (
            <React.Fragment key={step.key}>
              <div className="status-step">
                <div className={`status-dot ${isCompleted ? 'completed' : isActive ? 'active live-pulse' : 'pending'}`}>
                  {isCompleted ? <CheckCircle2 size={20} /> : step.icon}
                </div>
                <div className={`text-xs mt-3 font-medium transition-colors ${isCompleted ? 'text-green-400' : isActive ? 'text-orange-400' : 'text-slate-500'}`}>
                  {step.label}
                </div>
              </div>
              {index < steps.length - 1 && (
                <div className={`status-line ${isCompleted ? 'completed' : ''}`} />
              )}
            </React.Fragment>
          )
        })}
      </div>
    </div>
  )
}

export default OrderTracker
