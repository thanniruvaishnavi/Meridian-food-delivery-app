import React, { useState, useEffect } from 'react'
import { restaurantAPI } from '../api/client'
import { Restaurant, MenuItem } from '../types'
import { useOrders } from '../hooks/useOrders'
import OrderCard from '../components/OrderCard'
import toast from 'react-hot-toast'
import { Plus, Power, Save, X, Check, Image as ImageIcon } from 'lucide-react'
import { getFoodImage, getFallbackImage } from '../utils/foodImages'

interface MenuItemForm {
  name: string
  description: string
  price: string
  category: string
  image_url?: string
}

const RestaurantDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'orders' | 'menu' | 'profile'>('orders')
  const [profile, setProfile] = useState<Restaurant | null>(null)
  const [loadingProfile, setLoadingProfile] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileForm, setProfileForm] = useState({ name: '', address: '', cuisine_type: '', avg_prep_time_minutes: 30 })
  const [showAddModal, setShowAddModal] = useState(false)
  const [addingItem, setAddingItem] = useState(false)
  const [menuForm, setMenuForm] = useState<MenuItemForm>({ name: '', description: '', price: '', category: 'Main Course', image_url: '' })
  const { orders, fetchOrders } = useOrders(false)

  useEffect(() => { loadProfile() }, [])
  useEffect(() => { if (profile?.id && activeTab === 'orders') fetchOrders() }, [profile?.id, activeTab])

  const loadProfile = async () => {
    setLoadingProfile(true)
    try {
      const { data } = await restaurantAPI.getMine()
      if (data.length > 0) {
        setProfile(data[0])
        setProfileForm({
          name: data[0].name,
          address: data[0].address,
          cuisine_type: data[0].cuisine_type,
          avg_prep_time_minutes: data[0].avg_prep_time_minutes,
        })
      }
    } catch (err) {
      // Fallback: list all and show first
      try {
        const { data } = await restaurantAPI.list()
        if (data.length > 0) {
          setProfile(data[0])
          setProfileForm({ name: data[0].name, address: data[0].address, cuisine_type: data[0].cuisine_type, avg_prep_time_minutes: data[0].avg_prep_time_minutes })
        }
      } catch (_) { toast.error('Failed to load restaurant') }
    } finally {
      setLoadingProfile(false)
    }
  }

  const toggleStatus = async () => {
    if (!profile) return
    try {
      const { data } = await restaurantAPI.toggleOpen(profile.id)
      setProfile({ ...profile, is_open: data.is_open })
      toast.success(data.is_open ? '🟢 Restaurant is now Open' : '🔴 Restaurant is now Closed')
    } catch (err) {
      toast.error('Failed to update status')
    }
  }

  const saveProfile = async () => {
    if (!profile) return
    setSavingProfile(true)
    try {
      const { data } = await restaurantAPI.update(profile.id, {
        name: profileForm.name,
        address: profileForm.address,
        cuisine_type: profileForm.cuisine_type,
        avg_prep_time_minutes: Number(profileForm.avg_prep_time_minutes),
      })
      setProfile({ ...profile, ...data })
      toast.success('Profile saved!')
    } catch (err) {
      toast.error('Failed to save profile')
    } finally {
      setSavingProfile(false)
    }
  }

  const addMenuItem = async () => {
    if (!profile || !menuForm.name || !menuForm.price) return toast.error('Name and price are required')
    setAddingItem(true)
    try {
      const { data } = await restaurantAPI.addMenuItem(profile.id, {
        name: menuForm.name,
        description: menuForm.description,
        price: parseFloat(menuForm.price),
        category: menuForm.category,
        image_url: menuForm.image_url || undefined,
        is_available: true,
      })
      setProfile(prev => prev ? { ...prev, menu_items: [...(prev.menu_items || []), data] } : prev)
      setMenuForm({ name: '', description: '', price: '', category: 'Main Course', image_url: '' })
      setShowAddModal(false)
      toast.success(`${data.name} added to menu!`)
    } catch (err) {
      toast.error('Failed to add menu item')
    } finally {
      setAddingItem(false)
    }
  }

  const toggleItemAvailability = async (item: MenuItem) => {
    if (!profile) return
    try {
      await restaurantAPI.updateMenuItem(profile.id, item.id, { is_available: !item.is_available })
      setProfile(prev => prev ? {
        ...prev,
        menu_items: prev.menu_items?.map(m => m.id === item.id ? { ...m, is_available: !m.is_available } : m)
      } : prev)
      toast.success(`${item.name} is now ${!item.is_available ? 'available' : 'unavailable'}`)
    } catch (err) {
      toast.error('Failed to update item')
    }
  }

  const tabs = [
    { id: 'orders', label: 'Live Queue' },
    { id: 'menu', label: 'Menu' },
    { id: 'profile', label: 'Profile' },
  ] as const

  if (loadingProfile) {
    return (
      <div className="page-container flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-orange-500/30 border-t-orange-500 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-400">Loading restaurant...</p>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="page-container flex items-center justify-center">
        <div className="glass-card p-12 text-center max-w-md">
          <div className="text-5xl mb-4">🍽️</div>
          <h2 className="text-2xl font-bold mb-2">No Restaurant Found</h2>
          <p className="text-slate-400">Your account is not linked to any restaurant. Contact support.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="page-container pb-20">
      <div className="content-wrapper">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center pt-6 mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold">{profile.name}</h1>
            <p className="text-slate-400 text-sm mt-1">{profile.cuisine_type} · {profile.address}</p>
          </div>
          <button
            onClick={toggleStatus}
            className={`flex items-center gap-2 px-6 py-3 rounded-full font-bold shadow-lg transition-all ${
              profile.is_open
                ? 'bg-green-500 text-white'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            <Power size={18} />
            {profile.is_open ? '🟢 Accepting Orders' : '⚫ Offline'}
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/10 mb-8">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`px-6 py-4 font-medium transition-colors border-b-2 ${
                activeTab === tab.id
                  ? 'border-orange-500 text-orange-400'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div className="animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {[
                { label: 'Pending', count: orders.filter(o => o.status === 'pending').length, color: 'text-amber-400' },
                { label: 'Preparing', count: orders.filter(o => ['confirmed', 'preparing'].includes(o.status)).length, color: 'text-orange-400' },
                { label: 'Ready', count: orders.filter(o => o.status === 'ready_for_pickup').length, color: 'text-green-400' },
              ].map(stat => (
                <div key={stat.label} className="glass-card p-6 text-center">
                  <div className={`text-4xl font-bold mb-1 ${stat.color}`}>{stat.count}</div>
                  <div className="text-sm text-slate-400">{stat.label} Orders</div>
                </div>
              ))}
            </div>

            <div className="space-y-4">
              {orders.filter(o => !['delivered', 'cancelled', 'failed'].includes(o.status)).map(order => (
                <OrderCard key={order.id} order={order} role="restaurant_owner" onAction={fetchOrders} />
              ))}
              {orders.filter(o => !['delivered', 'cancelled', 'failed'].includes(o.status)).length === 0 && (
                <div className="glass-card p-16 text-center">
                  <div className="text-5xl mb-4">🎉</div>
                  <h3 className="text-xl font-bold text-slate-300 mb-2">All caught up!</h3>
                  <p className="text-slate-500">No active orders right now.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Menu Tab */}
        {activeTab === 'menu' && (
          <div className="animate-fade-in">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-2xl font-bold">Menu Management</h2>
                <p className="text-slate-400 text-sm mt-1">{profile.menu_items?.length || 0} items</p>
              </div>
              <button className="btn-primary" onClick={() => setShowAddModal(true)}>
                <Plus size={18} /> Add Item
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {profile.menu_items?.map(item => (
                <div key={item.id} className="glass-card p-5 flex flex-col justify-between">
                  <div className="flex justify-between items-start gap-4 mb-4">
                    <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-950 flex-shrink-0 border border-white/10">
                      <img
                        src={getFoodImage(item.name, item.category, item.image_url)}
                        alt={item.name}
                        onError={e => {
                          e.currentTarget.onerror = null
                          e.currentTarget.src = getFallbackImage(item.category)
                        }}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 pr-2">
                      <h4 className="font-bold text-lg">{item.name}</h4>
                      <p className="text-sm text-slate-400 mt-1 line-clamp-2">{item.description}</p>
                      <span className="text-xs text-slate-500 mt-1 inline-block">{item.category}</span>
                    </div>
                    <div className="font-bold text-orange-400 text-xl flex-shrink-0">${Number(item.price).toFixed(2)}</div>
                  </div>
                  <div className="flex justify-between items-center pt-4 border-t border-white/10">
                    <button
                      onClick={() => toggleItemAvailability(item)}
                      className={`flex items-center gap-2 text-sm font-medium px-3 py-1.5 rounded-full transition-all ${
                        item.is_available
                          ? 'bg-green-500/10 text-green-400 border border-green-500/20'
                          : 'bg-red-500/10 text-red-400 border border-red-500/20'
                      }`}
                    >
                      {item.is_available ? <Check size={14} /> : <X size={14} />}
                      {item.is_available ? 'Available' : 'Unavailable'}
                    </button>
                  </div>
                </div>
              ))}
              {(!profile.menu_items || profile.menu_items.length === 0) && (
                <div className="md:col-span-2 glass-card p-12 text-center">
                  <div className="text-4xl mb-3">🍽️</div>
                  <p className="text-slate-400 mb-4">No menu items yet.</p>
                  <button className="btn-primary" onClick={() => setShowAddModal(true)}><Plus size={16} />Add First Item</button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <div className="max-w-2xl mx-auto animate-fade-in">
            <div className="glass-card p-8">
              <h2 className="text-2xl font-bold mb-6">Restaurant Profile</h2>
              <div className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Restaurant Name</label>
                  <input type="text" className="input" value={profileForm.name}
                    onChange={e => setProfileForm(p => ({ ...p, name: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Address</label>
                  <input type="text" className="input" value={profileForm.address}
                    onChange={e => setProfileForm(p => ({ ...p, address: e.target.value }))} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Cuisine Type</label>
                    <input type="text" className="input" value={profileForm.cuisine_type}
                      onChange={e => setProfileForm(p => ({ ...p, cuisine_type: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Avg Prep Time (min)</label>
                    <input type="number" className="input" value={profileForm.avg_prep_time_minutes}
                      onChange={e => setProfileForm(p => ({ ...p, avg_prep_time_minutes: parseInt(e.target.value) || 30 }))} />
                  </div>
                </div>

                <div className="pt-2">
                  <div className="flex items-center gap-3 p-4 rounded-xl" style={{ background: profile.is_open ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.08)', border: `1px solid ${profile.is_open ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}` }}>
                    <div className={`w-3 h-3 rounded-full ${profile.is_open ? 'bg-green-500 live-pulse' : 'bg-red-500'}`}></div>
                    <span className={`font-medium ${profile.is_open ? 'text-green-400' : 'text-red-400'}`}>
                      {profile.is_open ? 'Currently accepting orders' : 'Currently closed'}
                    </span>
                    <span className="text-slate-500 text-sm ml-auto">Rating: ⭐ {profile.rating}</span>
                  </div>
                </div>
              </div>

              <button className="btn-primary w-full mt-8 py-4" onClick={saveProfile} disabled={savingProfile}>
                {savingProfile ? (
                  <><div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>Saving...</>
                ) : (
                  <><Save size={18} />Save Changes</>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Menu Item Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">Add Menu Item</h3>
              <button className="text-slate-400 hover:text-white transition-colors" onClick={() => setShowAddModal(false)}><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Item Name *</label>
                <input type="text" className="input" placeholder="e.g., Chicken Biryani" value={menuForm.name}
                  onChange={e => setMenuForm(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Description</label>
                <textarea className="input resize-none" style={{ minHeight: 80 }} placeholder="Describe the dish..."
                  value={menuForm.description} onChange={e => setMenuForm(p => ({ ...p, description: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Price ($) *</label>
                  <input type="number" step="0.01" min="0" className="input" placeholder="12.99" value={menuForm.price}
                    onChange={e => setMenuForm(p => ({ ...p, price: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Category</label>
                  <select className="input" value={menuForm.category}
                    onChange={e => setMenuForm(p => ({ ...p, category: e.target.value }))}>
                    {['Starter', 'Main Course', 'Dessert', 'Beverage', 'Side Dish', 'Combo'].map(c => (
                      <option key={c} value={c} style={{ background: '#1e293b' }}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Image URL (Optional)</label>
                <input type="text" className="input text-xs" placeholder="https://images.unsplash.com/... (or auto-assigned)" value={menuForm.image_url}
                  onChange={e => setMenuForm(p => ({ ...p, image_url: e.target.value }))} />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button className="btn-secondary flex-1" onClick={() => setShowAddModal(false)}>Cancel</button>
              <button className="btn-primary flex-1" onClick={addMenuItem} disabled={addingItem || !menuForm.name || !menuForm.price}>
                {addingItem ? 'Adding...' : <><Plus size={16} />Add Item</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default RestaurantDashboard
