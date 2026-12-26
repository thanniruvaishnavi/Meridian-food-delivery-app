import React, { useState, useEffect } from 'react'
import { deliveryAPI } from '../api/client'
import { DeliveryPartnerProfile, Order } from '../types'
import { useOrders } from '../hooks/useOrders'
import OrderCard from '../components/OrderCard'
import toast from 'react-hot-toast'
import { Power, MapPin, Target, Zap } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const DeliveryDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'assignments' | 'stats' | 'location'>('assignments')
  const [profile, setProfile] = useState<DeliveryPartnerProfile | null>(null)
  const { orders, fetchOrders } = useOrders(false)

  useEffect(() => {
    loadProfile()
  }, [])

  useEffect(() => {
    if (profile?.id && activeTab === 'assignments') {
      fetchOrders()
    }
  }, [profile?.id, activeTab, fetchOrders])

  const loadProfile = async () => {
    try {
      const { data } = await deliveryAPI.getProfile()
      setProfile(data)
    } catch (err: any) {
      if (err.response?.status === 404) {
        // Create profile if not exists
        try {
          const { data } = await deliveryAPI.createProfile({ vehicle_type: 'bike' })
          setProfile(data)
        } catch (createErr) {
          toast.error('Failed to create delivery profile')
        }
      }
    }
  }

  const toggleAvailability = async () => {
    if (!profile) return
    try {
      const { data } = await deliveryAPI.toggleAvailability()
      setProfile({ ...profile, is_available: data.is_available })
      toast.success(data.is_available ? '🟢 You are now Online' : '⚫ You are now Offline')
    } catch (err) {
      toast.error('Failed to update status')
    }
  }

  const simulateLocationUpdate = async () => {
    if (!profile) return
    try {
      // randomly move a bit
      const lat = (profile.current_latitude || 37.7749) + (Math.random() - 0.5) * 0.01
      const lng = (profile.current_longitude || -122.4194) + (Math.random() - 0.5) * 0.01
      await deliveryAPI.updateLocation(lat, lng)
      setProfile({...profile, current_latitude: lat, current_longitude: lng})
      toast.success('Location updated')
    } catch (err) {
      toast.error('Failed to update location')
    }
  }

  const activeOrders = orders.filter(o => ['assigned', 'ready_for_pickup', 'picked_up'].includes(o.status))
  const pastOrders = orders.filter(o => o.status === 'delivered')

  return (
    <div className="page-container pb-20">
      <div className="content-wrapper">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 pt-4 gap-4">
          <div className="flex space-x-2 border-b border-white/10 w-full md:w-auto">
            <button 
              className={`px-6 py-4 font-medium transition-colors border-b-2 ${activeTab === 'assignments' ? 'border-orange-500 text-orange-400' : 'border-transparent text-slate-400 hover:text-white'}`}
              onClick={() => setActiveTab('assignments')}
            >
              Current Assignment
            </button>
            <button 
              className={`px-6 py-4 font-medium transition-colors border-b-2 ${activeTab === 'stats' ? 'border-orange-500 text-orange-400' : 'border-transparent text-slate-400 hover:text-white'}`}
              onClick={() => setActiveTab('stats')}
            >
              My Stats
            </button>
            <button 
              className={`px-6 py-4 font-medium transition-colors border-b-2 ${activeTab === 'location' ? 'border-orange-500 text-orange-400' : 'border-transparent text-slate-400 hover:text-white'}`}
              onClick={() => setActiveTab('location')}
            >
              Location
            </button>
          </div>
          
          {profile && (
            <button 
              onClick={toggleAvailability}
              className={`flex items-center justify-center gap-2 px-8 py-3 rounded-full font-bold shadow-lg transition-all w-full md:w-auto text-lg ${profile.is_available ? 'bg-green-500 text-white shadow-green-500/30' : 'bg-slate-800 text-slate-400 border border-slate-700'}`}
            >
              <Power size={20} />
              {profile.is_available ? 'Go Offline' : 'Go Online'}
            </button>
          )}
        </div>

        {activeTab === 'assignments' && (
          <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
            {!profile?.is_available && activeOrders.length === 0 && (
              <div className="glass-card p-12 text-center">
                <Power size={48} className="mx-auto text-slate-600 mb-4" />
                <h2 className="text-2xl font-bold text-slate-400 mb-2">You are currently offline</h2>
                <p className="text-slate-500">Go online to start receiving delivery assignments.</p>
              </div>
            )}
            
            {profile?.is_available && activeOrders.length === 0 && (
              <div className="glass-card p-12 text-center relative overflow-hidden">
                <div className="absolute inset-0 flex items-center justify-center opacity-10">
                  <div className="w-64 h-64 border-4 border-orange-500 rounded-full animate-ping"></div>
                </div>
                <Zap size={48} className="mx-auto text-orange-500 mb-4 live-pulse rounded-full" />
                <h2 className="text-2xl font-bold mb-2">Finding optimal orders...</h2>
                <p className="text-slate-400">Meridian AI is matching you with the best delivery route.</p>
              </div>
            )}

            {activeOrders.map(order => (
              <OrderCard key={order.id} order={order} role="delivery_partner" onAction={fetchOrders} />
            ))}
          </div>
        )}

        {activeTab === 'stats' && profile && (
          <div className="animate-fade-in space-y-8 max-w-4xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="glass-card p-6 text-center">
                <div className="text-sm text-slate-400 mb-2">Total Deliveries</div>
                <div className="text-4xl font-bold text-orange-400">{profile.total_deliveries}</div>
              </div>
              <div className="glass-card p-6 text-center">
                <div className="text-sm text-slate-400 mb-2">Rating</div>
                <div className="text-4xl font-bold text-amber-400">{Number(profile.rating || 0).toFixed(1)} ⭐</div>
              </div>
              <div className="glass-card p-6 text-center">
                <div className="text-sm text-slate-400 mb-2">Workload Score</div>
                <div className="text-4xl font-bold text-blue-400">{Number(profile.workload_score || 0).toFixed(1)}</div>
              </div>
            </div>

            <h3 className="text-xl font-bold">Recent Deliveries</h3>
            <div className="space-y-4">
              {pastOrders.slice(0,5).map(order => (
                <div key={order.id} className="glass-card p-4 flex justify-between items-center">
                  <div>
                    <div className="font-bold">Order #{order.id.slice(0,8)}</div>
                    <div className="text-sm text-slate-400">{new Date(order.updated_at).toLocaleString()}</div>
                  </div>
                  <div className="badge badge-delivered">Delivered</div>
                </div>
              ))}
              {pastOrders.length === 0 && <p className="text-slate-500">No past deliveries found.</p>}
            </div>
          </div>
        )}

        {activeTab === 'location' && profile && (
          <div className="max-w-2xl mx-auto glass-card p-8 animate-fade-in text-center">
            <MapPin size={48} className="mx-auto text-orange-500 mb-6" />
            <h2 className="text-2xl font-bold mb-8">Location Tracking</h2>
            
            <div className="grid grid-cols-2 gap-4 mb-8 text-left">
              <div className="bg-slate-900 p-4 rounded-lg border border-white/5">
                <div className="text-sm text-slate-500 mb-1">Latitude</div>
                <div className="font-mono text-lg">{profile.current_latitude?.toFixed(6) || 'Unknown'}</div>
              </div>
              <div className="bg-slate-900 p-4 rounded-lg border border-white/5">
                <div className="text-sm text-slate-500 mb-1">Longitude</div>
                <div className="font-mono text-lg">{profile.current_longitude?.toFixed(6) || 'Unknown'}</div>
              </div>
            </div>

            <button onClick={simulateLocationUpdate} className="btn-secondary w-full py-4 text-lg">
              <Target className="mr-2" /> Simulate GPS Update
            </button>
            <p className="text-xs text-slate-500 mt-4">In a real app, this happens automatically via device GPS.</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default DeliveryDashboard
