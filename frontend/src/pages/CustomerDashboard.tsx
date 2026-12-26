import React, { useState, useEffect } from 'react'
import { restaurantAPI, orderAPI } from '../api/client'
import { Restaurant, MenuItem } from '../types'
import {
  Search, Star, Clock, MapPin, ShoppingBag, X, Tag, Sparkles,
  ChevronRight, Plus, Minus, ArrowLeft, ShieldCheck, Flame, Trash2, CheckCircle2
} from 'lucide-react'
import toast from 'react-hot-toast'
import OrderCard from '../components/OrderCard'
import { useOrders } from '../hooks/useOrders'
import SupportChat from '../components/SupportChat'
import PaymentModal from '../components/PaymentModal'
import {
  getFoodImage, isNonVegItem, getRestaurantBanner, getRestaurantOffers, getFallbackImage
} from '../utils/foodImages'

const CustomerDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'restaurants' | 'orders' | 'support'>('restaurants')
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCuisine, setSelectedCuisine] = useState<string>('All')
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null)
  const [menuSearchQuery, setMenuSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [vegOnlyFilter, setVegOnlyFilter] = useState(false)

  // Cart state
  const [cart, setCart] = useState<{ item: MenuItem; quantity: number }[]>([])
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false)
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [address, setAddress] = useState('Flat 402, Sunshine Heights, Jubilee Hills, Hyderabad')
  const [specialInstructions, setSpecialInstructions] = useState('')
  const [priority, setPriority] = useState<'normal' | 'high' | 'urgent'>('normal')

  const { orders, fetchOrders } = useOrders(activeTab === 'orders')

  useEffect(() => {
    if (activeTab === 'restaurants') {
      loadRestaurants()
    }
  }, [activeTab])

  const loadRestaurants = async () => {
    try {
      const { data } = await restaurantAPI.list(true)
      setRestaurants(data)
    } catch (err) {
      toast.error('Failed to load restaurants')
    }
  }

  const addToCart = (item: MenuItem) => {
    if (selectedRestaurant && item.restaurant_id !== selectedRestaurant.id) {
      if (window.confirm('Clear cart and start new order from this restaurant?')) {
        setCart([{ item, quantity: 1 }])
        toast.success(`Started new order with ${item.name}`)
        return
      } else return
    }

    setCart(prev => {
      const existing = prev.find(p => p.item.id === item.id)
      if (existing) {
        return prev.map(p => (p.item.id === item.id ? { ...p, quantity: p.quantity + 1 } : p))
      }
      return [...prev, { item, quantity: 1 }]
    })
    toast.success(`Added ${item.name} to cart`)
  }

  const decrementCart = (itemId: string) => {
    setCart(prev => {
      const existing = prev.find(p => p.item.id === itemId)
      if (existing && existing.quantity > 1) {
        return prev.map(p => (p.item.id === itemId ? { ...p, quantity: p.quantity - 1 } : p))
      }
      return prev.filter(p => p.item.id !== itemId)
    })
  }

  const removeFromCart = (itemId: string) => {
    setCart(prev => prev.filter(p => p.item.id !== itemId))
  }

  const clearCart = () => {
    if (cart.length > 0 && window.confirm('Clear all items from your cart?')) {
      setCart([])
      toast.success('Cart cleared')
    }
  }

  const handleOpenPayment = () => {
    if (!selectedRestaurant || cart.length === 0 || !address.trim()) {
      toast.error('Please verify your delivery address before proceeding')
      return
    }
    setIsMobileCartOpen(false)
    setIsPaymentModalOpen(true)
  }

  const handleConfirmOrder = async (paymentDetails: {
    mode: string
    transactionId: string
    totalPaid: number
    couponApplied?: string
  }) => {
    if (!selectedRestaurant) return

    try {
      const orderPayload = {
        restaurant_id: selectedRestaurant.id,
        delivery_address: address,
        delivery_latitude: 17.4325,
        delivery_longitude: 78.4070,
        special_instructions: `${specialInstructions ? specialInstructions + ' | ' : ''}[PAID via ${paymentDetails.mode} (Ref: ${paymentDetails.transactionId})${paymentDetails.couponApplied ? ' Promo: ' + paymentDetails.couponApplied : ''}]`,
        priority: priority,
        items: cart.map(c => ({
          menu_item_id: c.item.id,
          quantity: c.quantity,
        })),
      }

      await orderAPI.create(orderPayload)
      toast.success('🎉 Order Placed Successfully!')
      setCart([])
      setIsPaymentModalOpen(false)
      setActiveTab('orders')
      fetchOrders()
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to place order')
    }
  }

  // Cart calculations
  const cartSubtotal = cart.reduce((sum, c) => sum + Number(c.item.price) * c.quantity, 0)
  const cartItemCount = cart.reduce((sum, c) => sum + c.quantity, 0)
  const deliveryFee = priority === 'urgent' ? 4.99 : priority === 'high' ? 3.49 : 2.49
  const platformFee = 1.00
  const taxes = Number((cartSubtotal * 0.05).toFixed(2))
  const prioritySurcharge = priority === 'urgent' ? 3.00 : priority === 'high' ? 1.50 : 0
  const cartGrandTotal = cartSubtotal + deliveryFee + platformFee + taxes + prioritySurcharge

  // Filter restaurants
  const filteredRestaurants = restaurants.filter(r => {
    const matchSearch =
      r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.cuisine_type.toLowerCase().includes(searchQuery.toLowerCase())
    const matchCuisine =
      selectedCuisine === 'All' || r.cuisine_type.toLowerCase().includes(selectedCuisine.toLowerCase())
    return matchSearch && matchCuisine
  })

  // Categories in selected restaurant
  const menuCategories = selectedRestaurant?.menu_items
    ? ['All', ...Array.from(new Set(selectedRestaurant.menu_items.map(m => m.category)))]
    : ['All']

  // Filtered menu items
  const filteredMenuItems = selectedRestaurant?.menu_items?.filter(item => {
    const isVeg = !isNonVegItem(item.name, item.category)
    if (vegOnlyFilter && !isVeg) return false

    const matchCat = selectedCategory === 'All' || item.category === selectedCategory
    const matchSearch =
      item.name.toLowerCase().includes(menuSearchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(menuSearchQuery.toLowerCase())
    return matchCat && matchSearch
  }) || []

  return (
    <div className="page-container pb-28">
      <div className="content-wrapper">
        {/* Top Zomato Navigation Tabs */}
        <div className="flex items-center gap-3 border-b border-white/10 mb-8 pt-4 pb-2 overflow-x-auto scrollbar-none">
          <button
            className={`px-5 py-3 font-extrabold text-sm tracking-wide rounded-2xl transition-all flex items-center gap-2.5 ${
              activeTab === 'restaurants'
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/25 scale-[1.02]'
                : 'bg-slate-900/60 text-slate-400 hover:text-white hover:bg-slate-800 border border-white/5'
            }`}
            onClick={() => {
              setActiveTab('restaurants')
              setSelectedRestaurant(null)
            }}
          >
            <span className="text-base">🍽️</span>
            <span>Delivery & Dining</span>
          </button>

          <button
            className={`px-5 py-3 font-extrabold text-sm tracking-wide rounded-2xl transition-all flex items-center gap-2.5 relative ${
              activeTab === 'orders'
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/25 scale-[1.02]'
                : 'bg-slate-900/60 text-slate-400 hover:text-white hover:bg-slate-800 border border-white/5'
            }`}
            onClick={() => setActiveTab('orders')}
          >
            <span className="text-base">🛵</span>
            <span>My Orders</span>
            {orders.filter(o => !['delivered', 'cancelled', 'failed'].includes(o.status)).length > 0 && (
              <span className="bg-emerald-500 text-white font-mono text-[10px] px-1.5 py-0.5 rounded-full font-black animate-pulse">
                {orders.filter(o => !['delivered', 'cancelled', 'failed'].includes(o.status)).length}
              </span>
            )}
          </button>

          <button
            className={`px-5 py-3 font-extrabold text-sm tracking-wide rounded-2xl transition-all flex items-center gap-2.5 ${
              activeTab === 'support'
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/25 scale-[1.02]'
                : 'bg-slate-900/60 text-slate-400 hover:text-white hover:bg-slate-800 border border-white/5'
            }`}
            onClick={() => setActiveTab('support')}
          >
            <span className="text-base">🤖</span>
            <span>24x7 AI Support</span>
          </button>
        </div>

        {/* ========================================================================= */}
        {/* VIEW 1: RESTAURANT EXPLORE (ZOMATO HOME VIEW) */}
        {/* ========================================================================= */}
        {activeTab === 'restaurants' && !selectedRestaurant && (
          <div className="animate-fade-in space-y-8">
            {/* Hero Search & Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-white/10 rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
              <div className="max-w-2xl relative z-10">
                <div className="inline-flex items-center gap-2 text-xs font-extrabold text-orange-400 uppercase tracking-widest bg-orange-500/10 px-3 py-1 rounded-full border border-orange-500/20 mb-3">
                  <Sparkles size={14} /> Meridian Express Delivery · Hyderabad
                </div>
                <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight mb-4">
                  Order Food Online in Hyderabad
                </h1>
                <p className="text-slate-300 text-sm sm:text-base mb-6">
                  From wood-fired pizzas to authentic Japanese ramen and gourmet smash burgers.
                </p>

                {/* Instant Search Bar */}
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                  <input
                    type="text"
                    placeholder="Search for restaurants, dishes, cuisines..."
                    className="w-full bg-slate-950/90 border border-white/20 pl-12 pr-4 py-4 rounded-2xl text-white placeholder-slate-500 text-base shadow-inner focus:outline-none focus:border-orange-500 transition-colors"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X size={18} />
                    </button>
                  )}
                </div>
              </div>

              {/* Quick Cuisine Category Pills */}
              <div className="flex gap-2.5 overflow-x-auto pt-8 scrollbar-none">
                {[
                  { label: 'All', icon: '🔥' },
                  { label: 'Italian', icon: '🍕' },
                  { label: 'American', icon: '🍔' },
                  { label: 'Japanese', icon: '🍱' },
                  { label: 'Indian', icon: '🍛' },
                  { label: 'Desserts', icon: '🍰' },
                ].map(c => (
                  <button
                    key={c.label}
                    onClick={() => setSelectedCuisine(c.label)}
                    className={`px-5 py-2.5 rounded-2xl text-xs font-extrabold whitespace-nowrap transition-all flex items-center gap-2 border ${
                      selectedCuisine === c.label
                        ? 'bg-orange-500 border-orange-400 text-white shadow-lg shadow-orange-500/25 scale-105'
                        : 'bg-slate-900/90 border-white/10 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span className="text-base">{c.icon}</span>
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Restaurants Section */}
            <div>
              <div className="flex justify-between items-baseline mb-6">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-black text-white">Top Gourmet Outlets</h2>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">
                    Handcrafted meals ready for fast dispatch with real-time GPS tracking
                  </p>
                </div>
                <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">
                  {filteredRestaurants.length} Restaurants
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredRestaurants.map(r => {
                  const bannerImg = getRestaurantBanner(r.name)
                  const offers = getRestaurantOffers(r.name)
                  return (
                    <div
                      key={r.id}
                      onClick={() => setSelectedRestaurant(r)}
                      className="group bg-slate-900/90 border border-white/10 rounded-3xl overflow-hidden hover:border-orange-500/60 transition-all duration-300 shadow-xl hover:shadow-2xl hover:shadow-orange-500/10 cursor-pointer flex flex-col justify-between"
                    >
                      <div>
                        {/* Cover Image Container with Fallback */}
                        <div className="h-52 relative overflow-hidden bg-slate-950">
                          <img
                            src={bannerImg}
                            alt={r.name}
                            onError={e => {
                              e.currentTarget.onerror = null
                              e.currentTarget.src = getFallbackImage('Pizzas')
                            }}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent"></div>

                          {/* Top Badges */}
                          <div className="absolute top-3 inset-x-3 flex justify-between items-center z-10">
                            <span className="bg-slate-950/80 backdrop-blur-md text-[11px] font-extrabold px-3 py-1 rounded-full text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5 shadow-md">
                              <span className="w-2 h-2 rounded-full bg-emerald-500 live-pulse"></span>
                              Open Now
                            </span>
                            <span className="bg-slate-950/80 backdrop-blur-md text-[11px] font-extrabold px-3 py-1 rounded-full text-white border border-white/10 flex items-center gap-1 shadow-md">
                              <Clock size={12} className="text-orange-400" /> {r.avg_prep_time_minutes || 20} min
                            </span>
                          </div>

                          {/* Bottom Promo Tag on Image */}
                          {offers.length > 0 && (
                            <div className="absolute bottom-3 left-3 right-3 z-10">
                              <div className="bg-gradient-to-r from-orange-600/95 to-amber-600/95 backdrop-blur-sm text-white px-3 py-1.5 rounded-xl text-xs font-extrabold tracking-wide flex items-center gap-1.5 shadow-lg truncate">
                                <Tag size={13} />
                                <span className="truncate">{offers[0]}</span>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Restaurant Info */}
                        <div className="p-5">
                          <div className="flex justify-between items-start mb-2">
                            <h3 className="text-xl font-black text-white group-hover:text-orange-400 transition-colors">
                              {r.name}
                            </h3>
                            <div className="flex items-center gap-1 bg-emerald-600 text-white text-xs font-black px-2.5 py-1 rounded-xl shadow-sm">
                              <span>{Number(r.rating || 4.6).toFixed(1)}</span>
                              <Star size={11} className="fill-current" />
                            </div>
                          </div>

                          <p className="text-xs text-slate-400 mb-4">{r.cuisine_type} · {r.address}</p>

                          <div className="flex items-center justify-between text-xs text-slate-500 border-t border-white/5 pt-3">
                            <span className="flex items-center gap-1 text-slate-400 font-medium">
                              <MapPin size={13} className="text-orange-400" /> ~2.8 km away
                            </span>
                            <span className="text-orange-400 font-bold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                              Order Now <ChevronRight size={14} />
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW 2: RESTAURANT MENU (DESKTOP 2-COLUMN ZOMATO LAYOUT) */}
        {/* ========================================================================= */}
        {activeTab === 'restaurants' && selectedRestaurant && (
          <div className="animate-fade-in space-y-6">
            {/* Breadcrumb Navigation */}
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
              <button onClick={() => setSelectedRestaurant(null)} className="hover:text-white transition-colors">
                Home
              </button>
              <span>/</span>
              <button onClick={() => setSelectedRestaurant(null)} className="hover:text-white transition-colors">
                Hyderabad
              </button>
              <span>/</span>
              <span className="text-orange-400">{selectedRestaurant.name}</span>
            </div>

            {/* Restaurant Hero Card */}
            <div className="bg-slate-900 border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
              <div className="h-56 sm:h-64 w-full relative bg-slate-950">
                <img
                  src={getRestaurantBanner(selectedRestaurant.name)}
                  alt={selectedRestaurant.name}
                  onError={e => {
                    e.currentTarget.onerror = null
                    e.currentTarget.src = getFallbackImage('Pizzas')
                  }}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent"></div>

                <div className="absolute bottom-6 left-6 right-6 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-orange-400 mb-1">
                      {selectedRestaurant.cuisine_type} Specialty Kitchen
                    </div>
                    <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
                      {selectedRestaurant.name}
                    </h1>
                    <p className="text-slate-300 text-xs sm:text-sm mt-1 flex items-center gap-1.5">
                      <MapPin size={15} className="text-orange-400" />
                      {selectedRestaurant.address}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 bg-slate-900/90 backdrop-blur-md border border-white/10 p-3 rounded-2xl shadow-xl">
                    <div className="text-center pr-4 border-r border-white/10">
                      <div className="flex items-center justify-center gap-1 text-emerald-400 font-extrabold text-lg">
                        <Star size={16} className="fill-current" /> {selectedRestaurant.rating}
                      </div>
                      <div className="text-[10px] text-slate-400 font-semibold">1.5k+ ratings</div>
                    </div>
                    <div className="text-center">
                      <div className="text-white font-extrabold text-lg">
                        {selectedRestaurant.avg_prep_time_minutes}m
                      </div>
                      <div className="text-[10px] text-slate-400 font-semibold">Avg Prep Time</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Offer Banner Bar */}
              <div className="bg-slate-950 px-6 py-3 border-t border-white/5 flex gap-3 overflow-x-auto scrollbar-none">
                {getRestaurantOffers(selectedRestaurant.name).map((off, i) => (
                  <div
                    key={i}
                    className="bg-orange-500/10 border border-orange-500/20 px-3 py-1 rounded-xl text-xs font-bold text-orange-300 flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Tag size={12} className="text-orange-400" /> {off}
                  </div>
                ))}
              </div>
            </div>

            {/* Menu Controls Sticky Header */}
            <div className="sticky top-20 z-30 bg-slate-950/95 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-xl flex flex-col md:flex-row justify-between items-center gap-3">
              {/* Category Navigation Pills */}
              <div className="flex gap-2 overflow-x-auto w-full md:w-auto scrollbar-none">
                {menuCategories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                      selectedCategory === cat
                        ? 'bg-orange-500 text-white shadow-md'
                        : 'bg-slate-900 text-slate-400 hover:text-white border border-white/5'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                {/* Veg Only Switch (Iconic Zomato Feature) */}
                <button
                  onClick={() => setVegOnlyFilter(!vegOnlyFilter)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all ${
                    vegOnlyFilter
                      ? 'bg-emerald-950/80 border-emerald-500 text-emerald-400'
                      : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  <span className="w-3.5 h-3.5 rounded border border-emerald-500 flex items-center justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  </span>
                  <span>Veg Only</span>
                </button>

                {/* Dish Search */}
                <div className="relative flex-1 md:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={15} />
                  <input
                    type="text"
                    placeholder="Search dishes..."
                    value={menuSearchQuery}
                    onChange={e => setMenuSearchQuery(e.target.value)}
                    className="w-full bg-slate-900 border border-white/10 pl-8 pr-3 py-1.5 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>
            </div>

            {/* SPLIT 2-COLUMN VIEW: MENU ITEMS (LEFT) & STICKY CART (RIGHT) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* LEFT 8 COLS: MENU DISH CARDS */}
              <div className="lg:col-span-8 space-y-6">
                <div className="flex justify-between items-center px-1">
                  <h3 className="text-xl font-black text-white">
                    {selectedCategory === 'All' ? 'Full Menu' : selectedCategory}
                  </h3>
                  <span className="text-xs text-slate-500 font-semibold">{filteredMenuItems.length} dishes</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredMenuItems.map(item => {
                    const isNonVeg = isNonVegItem(item.name, item.category)
                    const dishImg = getFoodImage(item.name, item.category, item.image_url)
                    const inCart = cart.find(c => c.item.id === item.id)

                    return (
                      <div
                        key={item.id}
                        className="bg-slate-900/90 hover:bg-slate-850 border border-white/10 hover:border-orange-500/40 rounded-2xl p-4 pb-5 flex justify-between gap-3 transition-all duration-200 shadow-lg hover:shadow-xl group"
                      >
                        {/* Dish Details */}
                        <div className="flex-1 flex flex-col justify-between pr-2">
                          <div>
                            {/* Veg / Non-Veg Indicator Icon */}
                            <div className="flex items-center gap-2 mb-2">
                              <span
                                className={`w-4 h-4 rounded border flex items-center justify-center ${
                                  isNonVeg
                                    ? 'border-red-500 bg-red-950/40 text-red-500'
                                    : 'border-emerald-500 bg-emerald-950/40 text-emerald-500'
                                }`}
                                title={isNonVeg ? 'Non-Vegetarian' : 'Vegetarian'}
                              >
                                <span
                                  className={`w-2 h-2 rounded-full ${isNonVeg ? 'bg-red-500' : 'bg-emerald-500'}`}
                                ></span>
                              </span>

                              <span className="text-[10px] font-extrabold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                                ★ 4.8 Bestseller
                              </span>
                              <span className="text-[10px] font-extrabold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                                🛡️ SafeBite™ Verified
                              </span>
                            </div>

                            <h4 className="font-extrabold text-base text-white group-hover:text-orange-400 transition-colors mb-1 leading-snug">{item.name}</h4>

                            <div className="font-mono text-base font-black text-orange-400 mb-2">
                              ${Number(item.price).toFixed(2)}
                            </div>

                            <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-3">
                              {item.description}
                            </p>
                          </div>

                          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 font-medium">
                            <Clock size={12} /> ~{item.preparation_time_minutes || 15} mins prep
                          </div>
                        </div>

                        {/* Dish Image + Floating ADD Button */}
                        <div className="relative flex-shrink-0 flex flex-col items-center">
                          <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden shadow-md border border-white/10 bg-slate-950">
                            <img
                              src={dishImg}
                              alt={item.name}
                              onError={e => {
                                e.currentTarget.onerror = null
                                e.currentTarget.src = getFallbackImage(item.category)
                              }}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>

                          {/* Floating Button overlaying bottom */}
                          <div className="absolute -bottom-2.5 z-10">
                            {!inCart ? (
                              <button
                                onClick={() => addToCart(item)}
                                className="bg-slate-900 hover:bg-orange-500 text-orange-400 hover:text-white border-2 border-orange-500/60 hover:border-orange-500 font-extrabold text-xs uppercase tracking-wider px-5 py-1.5 rounded-xl shadow-lg shadow-orange-500/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-1 whitespace-nowrap"
                              >
                                <span>ADD</span>
                                <Plus size={13} className="stroke-[3]" />
                              </button>
                            ) : (
                              <div className="bg-gradient-to-r from-orange-500 to-amber-500 text-white font-black text-xs flex items-center rounded-xl shadow-xl shadow-orange-500/30 border border-orange-400/50 overflow-hidden">
                                <button
                                  onClick={() => decrementCart(item.id)}
                                  className="px-2.5 py-1.5 hover:bg-black/20 transition-colors active:scale-90"
                                >
                                  <Minus size={13} className="stroke-[3]" />
                                </button>
                                <span className="px-2 font-mono font-black">{inCart.quantity}</span>
                                <button
                                  onClick={() => addToCart(item)}
                                  className="px-2.5 py-1.5 hover:bg-black/20 transition-colors active:scale-90"
                                >
                                  <Plus size={13} className="stroke-[3]" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* RIGHT 4 COLS: ALWAYS-VISIBLE STICKY CART (ZOMATO DESKTOP PATTERN) */}
              <div className="hidden lg:block lg:col-span-4 sticky top-24">
                <div className="bg-slate-900/95 border border-white/10 rounded-3xl shadow-2xl p-6 backdrop-blur-xl space-y-5 max-h-[calc(100vh-120px)] flex flex-col justify-between overflow-y-auto">
                  <div className="flex justify-between items-center border-b border-white/10 pb-4">
                    <div>
                      <h3 className="text-xl font-black text-white flex items-center gap-2">
                        <ShoppingBag className="text-orange-400" size={20} />
                        Your Cart
                      </h3>
                      <p className="text-xs text-slate-400 truncate max-w-[200px]">{selectedRestaurant.name}</p>
                    </div>

                    {cart.length > 0 && (
                      <button
                        onClick={clearCart}
                        title="Clear Cart"
                        className="text-xs text-slate-400 hover:text-red-400 p-1 rounded transition-colors flex items-center gap-1"
                      >
                        <Trash2 size={14} /> Clear
                      </button>
                    )}
                  </div>

                  {/* Empty Cart View */}
                  {cart.length === 0 ? (
                    <div className="py-12 text-center space-y-3">
                      <div className="w-20 h-20 rounded-full bg-slate-800/80 border border-white/5 flex items-center justify-center text-3xl mx-auto shadow-inner">
                        🛒
                      </div>
                      <h4 className="font-bold text-white text-sm">Your Cart is Empty</h4>
                      <p className="text-xs text-slate-400 max-w-[220px] mx-auto leading-relaxed">
                        Add mouthwatering dishes from the menu to build your delicious order!
                      </p>
                    </div>
                  ) : (
                    /* Active Cart View */
                    <div className="space-y-4">
                      {/* Items List */}
                      <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                        {cart.map((c, i) => (
                          <div
                            key={i}
                            className="bg-slate-800/60 p-3 rounded-xl border border-white/5 flex justify-between items-center text-xs"
                          >
                            <div className="flex-1 pr-2 truncate">
                              <div className="font-bold text-white truncate">{c.item.name}</div>
                              <div className="font-mono text-orange-400">
                                ${(Number(c.item.price) * c.quantity).toFixed(2)}
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="bg-slate-900 border border-white/10 rounded-lg flex items-center font-mono">
                                <button
                                  onClick={() => decrementCart(c.item.id)}
                                  className="px-2 py-1 hover:text-orange-400"
                                >
                                  -
                                </button>
                                <span className="px-1.5 font-bold text-white">{c.quantity}</span>
                                <button
                                  onClick={() => addToCart(c.item)}
                                  className="px-2 py-1 hover:text-orange-400"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Delivery Address */}
                      <div className="border-t border-white/10 pt-3">
                        <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
                          Delivery Address
                        </label>
                        <input
                          type="text"
                          value={address}
                          onChange={e => setAddress(e.target.value)}
                          className="input text-xs py-2"
                        />
                      </div>

                      {/* Priority Dispatch Selector */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                            Dispatch Priority
                          </label>
                          <span className="text-[10px] text-orange-400 font-bold">
                            👨‍🍳 ~{selectedRestaurant.avg_prep_time_minutes || 20}m prep
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPriority('normal')}
                            className={`py-1.5 rounded-lg text-[11px] font-bold border transition-all ${
                              priority === 'normal'
                                ? 'bg-slate-700 border-orange-500 text-white'
                                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                            }`}
                          >
                            Standard
                          </button>
                          <button
                            type="button"
                            onClick={() => setPriority('high')}
                            className={`py-1.5 rounded-lg text-[11px] font-bold border transition-all ${
                              priority === 'high'
                                ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                            }`}
                          >
                            ⚡ High
                          </button>
                          <button
                            type="button"
                            onClick={() => setPriority('urgent')}
                            className={`py-1.5 rounded-lg text-[11px] font-bold border transition-all ${
                              priority === 'urgent'
                                ? 'bg-red-500/20 border-red-500 text-red-300'
                                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                            }`}
                          >
                            🚀 Urgent
                          </button>
                        </div>
                      </div>

                      {/* Bill Calculation */}
                      <div className="border-t border-white/10 pt-3 space-y-1.5 text-xs text-slate-400">
                        <div className="flex justify-between">
                          <span>Item Subtotal</span>
                          <span className="font-mono text-white">${cartSubtotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Delivery Fee</span>
                          <span className="font-mono text-white">${deliveryFee.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Taxes & GST (5%)</span>
                          <span className="font-mono text-white">${taxes.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-base font-black text-white pt-2 border-t border-white/10">
                          <span>To Pay</span>
                          <span className="font-mono text-orange-400">${cartGrandTotal.toFixed(2)}</span>
                        </div>
                      </div>

                      {/* Proceed to Checkout Button */}
                      <button
                        onClick={handleOpenPayment}
                        className="btn-primary w-full py-4 text-sm font-black shadow-xl shadow-orange-500/25 flex items-center justify-center gap-2"
                      >
                        <span>Proceed to Pay & Checkout</span>
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW 3: MY ORDERS WITH REAL-TIME GPS TRACKING */}
        {/* ========================================================================= */}
        {activeTab === 'orders' && (
          <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
            <div className="flex justify-between items-baseline mb-2">
              <div>
                <h2 className="text-2xl font-black text-white">Live Delivery Orders</h2>
                <p className="text-xs text-slate-400">Track active orders with live moving GPS telemetry</p>
              </div>
              <button
                onClick={fetchOrders}
                className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5"
              >
                Refresh
              </button>
            </div>

            {orders.map(order => (
              <OrderCard key={order.id} order={order} role="customer" onAction={fetchOrders} />
            ))}

            {orders.length === 0 && (
              <div className="glass-card p-16 text-center space-y-4">
                <div className="text-5xl">🛵</div>
                <h3 className="text-xl font-bold text-white">No orders placed yet</h3>
                <p className="text-slate-400 text-sm max-w-sm mx-auto">
                  Ready to eat? Explore our restaurants and place an order with instant payment simulation!
                </p>
                <button
                  onClick={() => setActiveTab('restaurants')}
                  className="btn-primary px-8 py-3 font-bold"
                >
                  Explore Restaurants
                </button>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW 4: AI CUSTOMER SUPPORT */}
        {/* ========================================================================= */}
        {activeTab === 'support' && (
          <div className="max-w-4xl mx-auto animate-fade-in">
            <SupportChat />
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MOBILE FLOATING CART BAR (WHEN ON SMALL SCREENS) */}
      {/* ========================================================================= */}
      {cart.length > 0 && activeTab === 'restaurants' && (
        <div className="lg:hidden fixed bottom-6 inset-x-4 max-w-xl mx-auto z-40 animate-slide-up">
          <div
            onClick={() => setIsMobileCartOpen(true)}
            className="bg-gradient-to-r from-orange-600 to-amber-600 text-white p-4 rounded-2xl shadow-2xl shadow-orange-500/30 border border-orange-400/40 flex justify-between items-center cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center font-bold">
                <ShoppingBag size={20} />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-orange-200">
                  {cartItemCount} ITEMS ADDED
                </div>
                <div className="text-lg font-black font-mono">${cartSubtotal.toFixed(2)}</div>
              </div>
            </div>

            <div className="flex items-center gap-2 font-bold text-sm bg-black/20 px-4 py-2 rounded-xl">
              <span>View Cart</span>
              <ChevronRight size={16} />
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MOBILE CART OVERLAY DRAWER */}
      {/* ========================================================================= */}
      {isMobileCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsMobileCartOpen(false)} />
          <div className="relative w-full max-w-md bg-slate-900 h-full border-l border-white/10 flex flex-col animate-slide-up shadow-2xl">
            <div className="p-6 border-b border-white/10 flex justify-between items-center">
              <div>
                <h3 className="text-2xl font-black text-white">Your Cart</h3>
                <p className="text-xs text-slate-400">{selectedRestaurant?.name}</p>
              </div>
              <button onClick={() => setIsMobileCartOpen(false)} className="text-slate-400 hover:text-white p-1">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.map((c, i) => (
                <div key={i} className="flex justify-between items-center bg-slate-800/60 p-3.5 rounded-xl border border-white/5">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-orange-500/20 text-orange-400 font-bold flex items-center justify-center text-xs">
                      {c.quantity}x
                    </span>
                    <div>
                      <div className="font-bold text-sm text-white">{c.item.name}</div>
                      <div className="text-xs text-slate-400 font-mono">${Number(c.item.price).toFixed(2)} each</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-white">
                      ${(Number(c.item.price) * c.quantity).toFixed(2)}
                    </span>
                    <button
                      className="text-slate-500 hover:text-red-400 p-1"
                      onClick={() => removeFromCart(c.item.id)}
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ))}

              <div className="pt-4 border-t border-white/10 space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Delivery Address *
                  </label>
                  <input
                    type="text"
                    className="input text-sm"
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    placeholder="Enter delivery address..."
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Cooking / Delivery Note
                  </label>
                  <textarea
                    className="input min-h-[60px] text-xs"
                    value={specialInstructions}
                    onChange={e => setSpecialInstructions(e.target.value)}
                    placeholder="e.g. Ring bell, extra spicy..."
                  />
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-white/10 bg-slate-950/80 backdrop-blur">
              <div className="flex justify-between text-lg font-bold mb-4">
                <span className="text-slate-400">Total Payable</span>
                <span className="text-orange-400 font-mono text-xl">${cartGrandTotal.toFixed(2)}</span>
              </div>
              <button
                className="btn-primary w-full py-4 text-base font-bold shadow-lg shadow-orange-500/25"
                onClick={handleOpenPayment}
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PAYMENT GATEWAY SIMULATION MODAL */}
      {/* ========================================================================= */}
      {selectedRestaurant && (
        <PaymentModal
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          cart={cart}
          restaurantName={selectedRestaurant.name}
          deliveryAddress={address}
          priority={priority}
          onConfirmOrder={handleConfirmOrder}
        />
      )}
    </div>
  )
}

export default CustomerDashboard
