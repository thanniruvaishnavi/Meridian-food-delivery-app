import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  MapPin, CreditCard, RefreshCw, Wallet, Ticket, FileText,
  Train, Briefcase, GraduationCap, Bookmark, Heart, Crown,
  ChevronRight, ChevronDown, ChevronUp, Edit3, ShieldCheck,
  CheckCircle2, Plus, X, ArrowLeft, LogOut, Bike, Store, UserCheck,
  Sun, Moon
} from 'lucide-react'
import toast from 'react-hot-toast'
import SafeBiteGuard from '../components/SafeBiteGuard'
import { authAPI } from '../api/client'
import { useTheme } from '../context/ThemeContext'

const UserProfile: React.FC = () => {
  const { user, logout } = useAuth()
  const { theme, toggleTheme, setTheme } = useTheme()
  const navigate = useNavigate()

  // Modals state
  const [activeModal, setActiveModal] = useState<string | null>(null)
  const [isBenefitsExpanded, setIsBenefitsExpanded] = useState(false)
  const [editingProfile, setEditingProfile] = useState(false)
  const [formData, setFormData] = useState({
    full_name: user?.full_name || 'Vaishnavi',
    phone: user?.phone || '+91 98765 43210',
    saved_address: user?.saved_address || 'Flat 402, Sunshine Heights, Jubilee Hills, Hyderabad',
    dietary_preferences: user?.dietary_preferences || 'All',
    allergies: user?.allergies || 'Peanuts, Gluten',
    wallet_balance: user?.wallet_balance || 250
  })

  // Sample addresses
  const [addresses, setAddresses] = useState([
    { id: '1', title: 'Home', address: user?.saved_address || 'Flat 402, Sunshine Heights, Jubilee Hills, Hyderabad', isDefault: true },
    { id: '2', title: 'Work', address: 'Building 12B, Mindspace IT Park, Hitech City, Hyderabad', isDefault: false }
  ])

  // Sample vouchers
  const vouchers = [
    { code: 'WELCOME150', discount: '₹150 OFF', desc: 'On orders above ₹399', expires: 'In 5 days' },
    { code: 'MERIDIANONE', discount: 'Free Delivery', desc: 'Unlimited zero delivery fee', expires: 'Active Plan' },
    { code: 'WEEKEND50', discount: '50% OFF up to ₹100', desc: 'On gourmet restaurants', expires: 'Sunday' }
  ]

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await authAPI.updateMe(formData)
      toast.success('Profile details saved successfully!')
      setEditingProfile(false)
      window.location.reload()
    } catch (err) {
      toast.error('Failed to update profile')
    }
  }

  const handleAddMoney = async () => {
    try {
      const newBalance = (formData.wallet_balance || 250) + 500
      await authAPI.updateMe({ wallet_balance: newBalance })
      setFormData({ ...formData, wallet_balance: newBalance })
      toast.success('₹500 added to Meridian Money!')
    } catch (err) {
      toast.error('Failed to add money')
    }
  }

  const displayName = user?.full_name || 'Vaishnavi'
  const displayPhone = user?.phone || '+91 98765 •••••'

  return (
    <div className="min-h-screen bg-slate-950 pb-28 pt-20">
      <div className="max-w-2xl mx-auto px-4">
        {/* Top Header Card - Matches Screenshot 2 gradient banner */}
        <div className="relative rounded-3xl overflow-hidden shadow-2xl mb-4 bg-gradient-to-br from-red-600 via-rose-600 to-amber-700 text-white p-6 sm:p-8">
          {/* Subtle background glow */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="flex items-start justify-between relative z-10">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                  {displayName}
                </h1>
                <button
                  onClick={() => setEditingProfile(true)}
                  className="p-1.5 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
                  title="Edit Profile"
                >
                  <Edit3 size={16} />
                </button>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-white/80 font-mono text-sm tracking-wide">
                  {displayPhone}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-black/20 border border-white/20">
                  {user?.role?.replace('_', ' ') || 'Customer'}
                </span>
              </div>
            </div>

            <button
              onClick={logout}
              className="p-2.5 rounded-2xl bg-black/20 hover:bg-black/40 border border-white/20 text-white transition-colors"
              title="Sign Out"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>

        {/* Meridian One Active Membership Card - Matches Screenshot 2 */}
        <div className="bg-slate-900 border border-white/10 rounded-2xl p-5 mb-4 shadow-lg">
          <div className="flex items-center justify-between cursor-pointer" onClick={() => setIsBenefitsExpanded(!isBenefitsExpanded)}>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-black text-orange-500 tracking-tight">
                  one
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500 text-white text-[10px] font-extrabold tracking-wider uppercase">
                  ACTIVE
                </span>
              </div>
              <div className="text-lg font-black text-white mt-1">
                ₹{user?.savings_amount || 165} saved in 35 days
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Explore all Meridian One benefits
              </div>
            </div>
            <div className="text-slate-400 hover:text-white p-2">
              {isBenefitsExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
            </div>
          </div>

          {isBenefitsExpanded && (
            <div className="mt-4 pt-4 border-t border-white/10 space-y-2 text-xs text-slate-300 animate-slide-up">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-emerald-400" />
                <span>Unlimited Free Delivery on orders over ₹199</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-emerald-400" />
                <span>Extra 10% - 30% OFF on 500+ top restaurant partners</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-emerald-400" />
                <span>VIP Priority Rider Assignment during peak hours</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={14} className="text-emerald-400" />
                <span>Zero surge fee during rains or high demand</span>
              </div>
            </div>
          )}
        </div>

        {/* 4 Quick Action Cards - Matches Screenshot 2 */}
        <div className="grid grid-cols-4 gap-2.5 mb-6">
          {/* 1. Saved Address */}
          <button
            onClick={() => setActiveModal('address')}
            className="bg-slate-900 hover:bg-slate-800/80 border border-white/10 rounded-2xl p-3 flex flex-col items-center justify-center text-center transition-all group hover:scale-[1.02]"
          >
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-200 group-hover:text-orange-400 mb-2">
              <MapPin size={20} />
            </div>
            <span className="text-xs font-semibold text-slate-200 leading-tight">
              Saved Address
            </span>
          </button>

          {/* 2. Payment Modes */}
          <button
            onClick={() => setActiveModal('payment')}
            className="bg-slate-900 hover:bg-slate-800/80 border border-white/10 rounded-2xl p-3 flex flex-col items-center justify-center text-center transition-all group hover:scale-[1.02]"
          >
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-200 group-hover:text-orange-400 mb-2">
              <CreditCard size={20} />
            </div>
            <span className="text-xs font-semibold text-slate-200 leading-tight">
              Payment Modes
            </span>
          </button>

          {/* 3. My Refunds */}
          <button
            onClick={() => setActiveModal('refunds')}
            className="bg-slate-900 hover:bg-slate-800/80 border border-white/10 rounded-2xl p-3 flex flex-col items-center justify-center text-center transition-all group hover:scale-[1.02]"
          >
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-200 group-hover:text-orange-400 mb-2">
              <RefreshCw size={20} />
            </div>
            <span className="text-xs font-semibold text-slate-200 leading-tight">
              My Refunds
            </span>
          </button>

          {/* 4. Meridian Money (Wallet) */}
          <button
            onClick={() => setActiveModal('wallet')}
            className="bg-slate-900 hover:bg-slate-800/80 border border-white/10 rounded-2xl p-3 flex flex-col items-center justify-center text-center transition-all group hover:scale-[1.02]"
          >
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-200 group-hover:text-orange-400 mb-2">
              <Wallet size={20} />
            </div>
            <span className="text-xs font-semibold text-slate-200 leading-tight">
              Meridian Money
            </span>
          </button>
        </div>

        {/* Role-Specific Identity & Verification Details (If Rider or Restaurant) */}
        {user?.role === 'delivery_partner' && (
          <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-5 mb-6 shadow-lg">
            <div className="flex items-center gap-2 mb-3">
              <Bike className="text-amber-400" size={20} />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Rider Verification & Identity Proofs
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <div className="text-slate-400 text-[11px]">Driving License No</div>
                <div className="text-white font-mono font-bold mt-1">
                  {user.delivery_profile?.driving_license_no || 'DL-0420110012345'}
                </div>
                <span className="text-[10px] text-emerald-400 mt-0.5 inline-block">✓ RTO Verified</span>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <div className="text-slate-400 text-[11px]">Aadhaar Card No</div>
                <div className="text-white font-mono font-bold mt-1">
                  {user.delivery_profile?.aadhaar_no || '••••-••••-9012'}
                </div>
                <span className="text-[10px] text-emerald-400 mt-0.5 inline-block">✓ UIDAI Verified</span>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <div className="text-slate-400 text-[11px]">Vehicle Type & Plate</div>
                <div className="text-white font-bold mt-1">
                  {user.delivery_profile?.vehicle_type || 'Bike'} ({user.delivery_profile?.vehicle_number || 'TS 09 AB 1234'})
                </div>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <div className="text-slate-400 text-[11px]">Partner Status</div>
                <div className="text-emerald-400 font-bold mt-1 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span> Active Fleet Partner
                </div>
              </div>
            </div>
          </div>
        )}

        {user?.role === 'restaurant_owner' && (
          <div className="bg-slate-900 border border-orange-500/30 rounded-2xl p-5 mb-6 shadow-lg">
            <div className="flex items-center gap-2 mb-3">
              <Store className="text-orange-400" size={20} />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Restaurant Compliance & Mandatory Documents
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <div className="text-slate-400 text-[11px]">FSSAI License (14-Digit)</div>
                <div className="text-white font-mono font-bold mt-1">
                  {user.restaurants?.[0]?.fssai_license || '11523000001234'}
                </div>
                <span className="text-[10px] text-emerald-400 mt-0.5 inline-block">✓ Active FSSAI Certificate</span>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <div className="text-slate-400 text-[11px]">GSTIN Registration</div>
                <div className="text-white font-mono font-bold mt-1">
                  {user.restaurants?.[0]?.gstin || '36AABCU9603R1ZM'}
                </div>
                <span className="text-[10px] text-emerald-400 mt-0.5 inline-block">✓ Section 52 TCS Compliant</span>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <div className="text-slate-400 text-[11px]">Outlet Location & Place</div>
                <div className="text-white font-bold mt-1">
                  {user.restaurants?.[0]?.place || 'Jubilee Hills, Hyderabad'}
                </div>
              </div>
              <div className="bg-white/5 p-3 rounded-xl border border-white/10">
                <div className="text-slate-400 text-[11px]">Bank Settlement Account</div>
                <div className="text-white font-mono font-bold mt-1">
                  {user.restaurants?.[0]?.bank_name || 'HDFC Bank'} •••• {user.restaurants?.[0]?.bank_account_no?.slice(-4) || '5678'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Exclusive Feature: SafeBite™ AI Allergen Guard */}
        <div className="mb-6">
          <SafeBiteGuard
            userAllergies={formData.allergies}
            userDiet={formData.dietary_preferences}
          />
        </div>

        {/* App Appearance & Theme (Dark / White Mode) */}
        <div className="bg-slate-900 border border-white/10 rounded-2xl p-4 mb-6 shadow-lg flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all ${
              theme === 'dark' ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' : 'bg-indigo-50 border-indigo-200 text-indigo-600'
            }`}>
              {theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
            </div>
            <div>
              <div className="text-sm font-bold text-white">App Theme</div>
              <div className="text-xs text-slate-400">
                {theme === 'dark' ? '🌙 Dark Mode Active' : '☀️ White Mode Active'}
              </div>
            </div>
          </div>

          <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
            <button
              onClick={() => setTheme('dark')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                theme === 'dark'
                  ? 'bg-orange-500 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Moon size={14} />
              <span>Dark</span>
            </button>
            <button
              onClick={() => setTheme('light')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                theme === 'light'
                  ? 'bg-orange-500 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sun size={14} />
              <span>White</span>
            </button>
          </div>
        </div>

        {/* 9 Menu Rows - Exact match to Screenshot 2 */}
        <div className="bg-slate-900 border border-white/10 rounded-2xl divide-y divide-white/5 overflow-hidden shadow-lg mb-8">
          {/* 1. Co-branded card */}
          <div
            onClick={() => setActiveModal('credit-card')}
            className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <CreditCard size={18} className="text-slate-400 group-hover:text-orange-400" />
              <span className="text-sm font-semibold text-slate-200">
                Meridian HDFC Bank Credit Card
              </span>
            </div>
            <ChevronRight size={18} className="text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
          </div>

          {/* 2. My Vouchers */}
          <div
            onClick={() => setActiveModal('vouchers')}
            className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <Ticket size={18} className="text-slate-400 group-hover:text-orange-400" />
              <span className="text-sm font-semibold text-slate-200">
                My Vouchers
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 font-bold">
                {user?.vouchers_count || 3} Available
              </span>
              <ChevronRight size={18} className="text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
            </div>
          </div>

          {/* 3. Account Statements */}
          <div
            onClick={() => setActiveModal('statements')}
            className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <FileText size={18} className="text-slate-400 group-hover:text-orange-400" />
              <span className="text-sm font-semibold text-slate-200">
                Account Statements
              </span>
            </div>
            <ChevronRight size={18} className="text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
          </div>

          {/* 4. Order Food on Train */}
          <div
            onClick={() => setActiveModal('train')}
            className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <Train size={18} className="text-slate-400 group-hover:text-orange-400" />
              <span className="text-sm font-semibold text-slate-200">
                Order Food on Train
              </span>
            </div>
            <ChevronRight size={18} className="text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
          </div>

          {/* 5. Corporate Rewards */}
          <div
            onClick={() => setActiveModal('corporate')}
            className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <Briefcase size={18} className="text-slate-400 group-hover:text-orange-400" />
              <span className="text-sm font-semibold text-slate-200">
                Corporate Rewards
              </span>
            </div>
            <ChevronRight size={18} className="text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
          </div>

          {/* 6. Student Rewards */}
          <div
            onClick={() => setActiveModal('student')}
            className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <GraduationCap size={18} className="text-slate-400 group-hover:text-orange-400" />
              <span className="text-sm font-semibold text-slate-200">
                Student Rewards
              </span>
            </div>
            <ChevronRight size={18} className="text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
          </div>

          {/* 7. My Instamart Wishlist */}
          <div
            onClick={() => setActiveModal('wishlist')}
            className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <Bookmark size={18} className="text-slate-400 group-hover:text-orange-400" />
              <span className="text-sm font-semibold text-slate-200">
                My Instamart Wishlist
              </span>
            </div>
            <ChevronRight size={18} className="text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
          </div>

          {/* 8. Favourites */}
          <div
            onClick={() => setActiveModal('favourites')}
            className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <Heart size={18} className="text-slate-400 group-hover:text-orange-400" />
              <span className="text-sm font-semibold text-slate-200">
                Favourites
              </span>
            </div>
            <ChevronRight size={18} className="text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
          </div>

          {/* 9. Partner Rewards */}
          <div
            onClick={() => setActiveModal('partner-rewards')}
            className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <Crown size={18} className="text-slate-400 group-hover:text-orange-400" />
              <span className="text-sm font-semibold text-slate-200">
                Partner Rewards
              </span>
            </div>
            <ChevronRight size={18} className="text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
          </div>
        </div>

        {/* Floating / Sticky Black Pill Button: "BROWSE PAST ORDERS" - Matching Screenshot 2 */}
        <div className="fixed bottom-6 left-0 right-0 flex justify-center z-40 pointer-events-none px-4">
          <button
            onClick={() => navigate('/customer')}
            className="pointer-events-auto bg-black hover:bg-slate-900 text-white font-extrabold text-xs uppercase tracking-widest py-3.5 px-8 rounded-full shadow-2xl border border-white/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
          >
            <span>BROWSE PAST ORDERS</span>
          </button>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {editingProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="glass-card w-full max-w-md p-6 rounded-2xl border border-white/10 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">Edit Profile Details</h3>
              <button onClick={() => setEditingProfile(false)} className="text-slate-400 hover:text-white">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Full Name</label>
                <input
                  type="text"
                  className="input"
                  value={formData.full_name}
                  onChange={e => setFormData({ ...formData, full_name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Mobile Phone</label>
                <input
                  type="tel"
                  className="input"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Delivery Address</label>
                <input
                  type="text"
                  className="input"
                  value={formData.saved_address}
                  onChange={e => setFormData({ ...formData, saved_address: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Allergies (SafeBite™ AI)</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. Peanuts, Gluten, Dairy"
                  value={formData.allergies}
                  onChange={e => setFormData({ ...formData, allergies: e.target.value })}
                />
              </div>
              <button type="submit" className="btn-primary w-full py-3 text-sm font-bold mt-2">
                Save Profile Changes
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Generic Modal Drawer for Menu Items */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="glass-card w-full max-w-md p-6 rounded-2xl border border-white/10 animate-slide-up relative">
            <button
              onClick={() => setActiveModal(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X size={20} />
            </button>

            {/* Modal: Saved Address */}
            {activeModal === 'address' && (
              <div>
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <MapPin size={20} className="text-orange-400" /> Saved Delivery Addresses
                </h3>
                <div className="space-y-3">
                  {addresses.map(a => (
                    <div key={a.id} className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-white text-xs">{a.title}</span>
                        {a.isDefault && (
                          <span className="text-[10px] bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded font-bold">
                            DEFAULT
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-300">{a.address}</p>
                    </div>
                  ))}
                  <button
                    onClick={() => toast.success('Address modal: GPS Pin Updated')}
                    className="btn-primary w-full py-2.5 text-xs font-bold mt-2 flex items-center justify-center gap-1.5"
                  >
                    <Plus size={16} /> Add New Address
                  </button>
                </div>
              </div>
            )}

            {/* Modal: Payment Modes */}
            {activeModal === 'payment' && (
              <div>
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <CreditCard size={20} className="text-orange-400" /> Payment Modes
                </h3>
                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-white">Google Pay / PhonePe UPI</div>
                      <div className="text-slate-400 text-[11px] font-mono">vaishnavi@okhdfcbank</div>
                    </div>
                    <span className="text-emerald-400 text-[11px] font-semibold">Primary</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-white">HDFC Bank Millennia Card</div>
                      <div className="text-slate-400 text-[11px] font-mono">•••• 4321</div>
                    </div>
                    <span className="text-slate-400 text-[11px]">Saved</span>
                  </div>
                  <button
                    onClick={() => toast.success('Add card flow opened')}
                    className="btn-primary w-full py-2.5 text-xs font-bold mt-3"
                  >
                    + Add New Card or UPI
                  </button>
                </div>
              </div>
            )}

            {/* Modal: My Refunds */}
            {activeModal === 'refunds' && (
              <div>
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <RefreshCw size={20} className="text-orange-400" /> My Refunds (RAG Auto-Resolved)
                </h3>
                <div className="space-y-3 text-xs">
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                    <div className="flex items-center justify-between font-bold text-emerald-400">
                      <span>₹240.00 Refunded</span>
                      <span>COMPLETED</span>
                    </div>
                    <p className="text-slate-300 mt-1">Issue: Missing Garlic Bread (Order #ORD-781)</p>
                    <span className="text-[10px] text-slate-400">Credited to Meridian Money within 15 mins via RAG AI Support</span>
                  </div>
                </div>
              </div>
            )}

            {/* Modal: Meridian Money */}
            {activeModal === 'wallet' && (
              <div>
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <Wallet size={20} className="text-orange-400" /> Meridian Money Wallet
                </h3>
                <div className="p-5 rounded-2xl bg-gradient-to-r from-orange-500/20 to-amber-500/10 border border-orange-500/30 text-center mb-4">
                  <div className="text-xs text-slate-300">Available Balance</div>
                  <div className="text-3xl font-black text-white mt-1">₹{formData.wallet_balance}</div>
                  <div className="text-[11px] text-emerald-400 mt-1">Instant 1-click checkout active</div>
                </div>
                <button
                  onClick={handleAddMoney}
                  className="btn-primary w-full py-3 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Plus size={16} /> Add ₹500 to Wallet
                </button>
              </div>
            )}

            {/* Modal: Vouchers */}
            {activeModal === 'vouchers' && (
              <div>
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <Ticket size={20} className="text-orange-400" /> Active Discount Vouchers
                </h3>
                <div className="space-y-2 text-xs">
                  {vouchers.map(v => (
                    <div key={v.code} className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                      <div>
                        <div className="font-mono font-bold text-orange-400">{v.code}</div>
                        <div className="text-white font-semibold mt-0.5">{v.discount}</div>
                        <div className="text-slate-400 text-[10px]">{v.desc}</div>
                      </div>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(v.code)
                          toast.success(`Copied code ${v.code}!`)
                        }}
                        className="px-2.5 py-1 bg-white/10 hover:bg-white/20 rounded font-bold text-xs"
                      >
                        Copy
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Modal: Other Menu features */}
            {['credit-card', 'statements', 'train', 'corporate', 'student', 'wishlist', 'favourites', 'partner-rewards'].includes(activeModal) && (
              <div className="text-center py-4">
                <div className="w-12 h-12 mx-auto rounded-full bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 mb-3">
                  <Crown size={24} />
                </div>
                <h3 className="text-lg font-bold text-white capitalize mb-1">
                  {activeModal.replace('-', ' ')}
                </h3>
                <p className="text-xs text-slate-300 max-w-xs mx-auto">
                  Seamlessly synchronized with your Meridian One membership and verified profile details.
                </p>
                <button
                  onClick={() => setActiveModal(null)}
                  className="btn-primary py-2.5 px-6 text-xs font-bold mt-4"
                >
                  Got it
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default UserProfile
