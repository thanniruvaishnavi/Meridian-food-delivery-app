import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  Store, Eye, EyeOff, Mail, Lock, Phone, MapPin, ShieldCheck,
  Building2, CreditCard, FileCheck, CheckCircle2, AlertCircle
} from 'lucide-react'
import toast from 'react-hot-toast'
import RestaurantRegistrationModal from '../components/RestaurantRegistrationModal'

const cuisineTypes = [
  'Biryani & Hyderabadi',
  'North Indian',
  'South Indian',
  'Italian & Pizza',
  'Chinese & Asian',
  'Burgers & Fast Food',
  'Bakery & Desserts',
  'Cafe & Continental'
]

const kycDocTypes = [
  'Aadhaar Card',
  'PAN Card',
  'Passport',
  'Voter ID',
  'Driving License'
]

const RestaurantRegister: React.FC = () => {
  const [formData, setFormData] = useState({
    // User login
    full_name: '',
    email: '',
    phone: '',
    password: '',
    role: 'restaurant_owner',

    // Restaurant Basic & Place
    restaurant_name: '',
    restaurant_place: 'Jubilee Hills',
    restaurant_address: '',
    restaurant_cuisine: 'Biryani & Hyderabadi',
    restaurant_description: '',
    restaurant_phone: '',
    avg_prep_time_minutes: 25,

    // 1. Mandatory Legal & Tax Documents (From Screenshot 1)
    fssai_license: '',
    pan_number: '',
    gstin: '',
    bank_name: '',
    bank_account_no: '',
    bank_ifsc: '',
    bank_account_holder: '',
    local_trade_license: '',

    // 2. Owner Information & KYC (From Screenshot 1)
    owner_name: '',
    owner_kyc_type: 'Aadhaar Card',
    owner_kyc_number: ''
  })

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate 14-digit FSSAI
    const cleanFssai = formData.fssai_license.replace(/\D/g, '')
    if (cleanFssai.length !== 14) {
      toast.error('FSSAI License must be exactly 14 digits as per Food Safety Authority')
      return
    }

    // Validate GSTIN (15 chars)
    if (formData.gstin && formData.gstin.trim().length !== 15) {
      toast.error('GSTIN must be a 15-character valid registration code')
      return
    }

    // Validate PAN (10 chars)
    if (formData.pan_number && formData.pan_number.trim().length !== 10) {
      toast.error('PAN must be a 10-character alphanumeric number')
      return
    }

    setLoading(true)
    try {
      await register({
        ...formData,
        owner_name: formData.owner_name || formData.full_name,
        bank_account_holder: formData.bank_account_holder || formData.full_name
      })
      toast.success('🎉 Restaurant Registered & Verified!')
      setIsModalOpen(true)
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to register restaurant')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-container py-8 px-4 sm:px-6 max-w-4xl mx-auto">
      <div className="glass-card p-6 md:p-10 border border-orange-500/30 rounded-2xl animate-slide-up shadow-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 text-xs font-semibold uppercase tracking-wider mb-2">
            <Store size={14} /> Restaurant Partner Program
          </span>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white">
            Register Your Restaurant
          </h1>
          <p className="text-slate-400 text-sm mt-2 max-w-xl mx-auto">
            Expand your food business on Meridian. Standard merchant onboarding with instant legal & tax verification.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Section 1: Place & Restaurant Profile */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-white/10">
              <Building2 className="text-orange-400" size={20} />
              <h2 className="text-base font-bold text-white uppercase tracking-wide">
                1. Restaurant Profile & Location (Place)
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  Restaurant Name *
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. Royal Bawarchi Grand"
                  value={formData.restaurant_name}
                  onChange={e => setFormData({ ...formData, restaurant_name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  Cuisine Speciality *
                </label>
                <select
                  className="input bg-slate-900"
                  value={formData.restaurant_cuisine}
                  onChange={e => setFormData({ ...formData, restaurant_cuisine: e.target.value })}
                >
                  {cuisineTypes.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1 flex items-center justify-between">
                  <span>Place / Locality / Area *</span>
                  <span className="text-[10px] text-orange-400 font-normal">Hub Area</span>
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                  <input
                    type="text"
                    className="input pl-9"
                    placeholder="e.g. Jubilee Hills, Hyderabad"
                    value={formData.restaurant_place}
                    onChange={e => setFormData({ ...formData, restaurant_place: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  Average Preparation Time (Mins)
                </label>
                <input
                  type="number"
                  className="input"
                  min={10}
                  max={90}
                  value={formData.avg_prep_time_minutes}
                  onChange={e => setFormData({ ...formData, avg_prep_time_minutes: parseInt(e.target.value) || 20 })}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                Full Physical Address *
              </label>
              <textarea
                className="input min-h-[60px] py-2"
                placeholder="Door No, Building, Street, Landmark, Pincode"
                value={formData.restaurant_address}
                onChange={e => setFormData({ ...formData, restaurant_address: e.target.value })}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                Short Description / Tagline
              </label>
              <input
                type="text"
                className="input text-xs"
                placeholder="Authentic dum biryani and Mughlai delights prepared with heritage recipes."
                value={formData.restaurant_description}
                onChange={e => setFormData({ ...formData, restaurant_description: e.target.value })}
              />
            </div>
          </div>

          {/* Section 2: Mandatory Legal & Tax Documents (From Screenshot 1) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <ShieldCheck className="text-orange-400" size={20} />
                <h2 className="text-base font-bold text-white uppercase tracking-wide">
                  2. Mandatory Legal & Tax Documents
                </h2>
              </div>
              <span className="text-xs text-orange-400 font-semibold px-2 py-0.5 rounded bg-orange-500/10 border border-orange-500/20">
                Government Compliance
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* FSSAI */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1 flex items-center justify-between">
                  <span>FSSAI License / Registration *</span>
                  <span className="text-[10px] text-emerald-400 font-mono">14 Digits</span>
                </label>
                <input
                  type="text"
                  maxLength={14}
                  className="input font-mono"
                  placeholder="e.g. 11523000001234"
                  value={formData.fssai_license}
                  onChange={e => setFormData({ ...formData, fssai_license: e.target.value.replace(/\D/g, '') })}
                  required
                />
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Food Safety and Standards Authority of India certificate.
                </p>
              </div>

              {/* GSTIN */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1 flex items-center justify-between">
                  <span>GST Registration (GSTIN) *</span>
                  <span className="text-[10px] text-emerald-400 font-mono">15 Chars (Section 52 TCS)</span>
                </label>
                <input
                  type="text"
                  maxLength={15}
                  className="input font-mono uppercase"
                  placeholder="e.g. 36AABCU9603R1ZM"
                  value={formData.gstin}
                  onChange={e => setFormData({ ...formData, gstin: e.target.value.toUpperCase() })}
                  required
                />
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Mandatory for aggregator platforms to collect TCS.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* PAN */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1 flex items-center justify-between">
                  <span>PAN Card Number *</span>
                  <span className="text-[10px] text-emerald-400 font-mono">10 Chars</span>
                </label>
                <input
                  type="text"
                  maxLength={10}
                  className="input font-mono uppercase"
                  placeholder="e.g. ABCDE1234F"
                  value={formData.pan_number}
                  onChange={e => setFormData({ ...formData, pan_number: e.target.value.toUpperCase() })}
                  required
                />
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Permanent Account Number of business or owner.
                </p>
              </div>

              {/* Local License */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1 flex items-center justify-between">
                  <span>Local Municipal / Trade License</span>
                  <span className="text-[10px] text-slate-400 font-normal">City / State</span>
                </label>
                <input
                  type="text"
                  className="input text-xs"
                  placeholder="e.g. GHMC/EST/2024/7612"
                  value={formData.local_trade_license}
                  onChange={e => setFormData({ ...formData, local_trade_license: e.target.value })}
                />
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Shop and Establishment License or Municipal Trade License.
                </p>
              </div>
            </div>

            {/* Bank Account Details */}
            <div className="p-4 rounded-xl bg-slate-900/60 border border-white/10 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                <CreditCard size={16} className="text-orange-400" />
                Bank Account Details (For Online Order Payment Settlements)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Bank Name *</label>
                  <input
                    type="text"
                    className="input text-xs"
                    placeholder="e.g. HDFC Bank / SBI"
                    value={formData.bank_name}
                    onChange={e => setFormData({ ...formData, bank_name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Account Number *</label>
                  <input
                    type="text"
                    className="input text-xs font-mono"
                    placeholder="50100234567890"
                    value={formData.bank_account_no}
                    onChange={e => setFormData({ ...formData, bank_account_no: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">IFSC Code *</label>
                  <input
                    type="text"
                    maxLength={11}
                    className="input text-xs font-mono uppercase"
                    placeholder="HDFC0001234"
                    value={formData.bank_ifsc}
                    onChange={e => setFormData({ ...formData, bank_ifsc: e.target.value.toUpperCase() })}
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Owner Information & Account Details */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-white/10">
              <FileCheck className="text-orange-400" size={20} />
              <h2 className="text-base font-bold text-white uppercase tracking-wide">
                3. Restaurant Owner & Login Account Information
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  Owner Full Name *
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. Vaishnavi Sharma"
                  value={formData.full_name}
                  onChange={e => setFormData({ ...formData, full_name: e.target.value, owner_name: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  Owner Contact Phone *
                </label>
                <input
                  type="tel"
                  className="input"
                  placeholder="+91 98765 43210"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value, restaurant_phone: e.target.value })}
                  required
                />
              </div>
            </div>

            {/* Owner KYC (From Screenshot 1) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  Owner KYC Identity Proof Type *
                </label>
                <select
                  className="input bg-slate-900"
                  value={formData.owner_kyc_type}
                  onChange={e => setFormData({ ...formData, owner_kyc_type: e.target.value })}
                >
                  {kycDocTypes.map(k => (
                    <option key={k} value={k}>{k}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  KYC Document Number (Aadhaar / Passport / Voter ID) *
                </label>
                <input
                  type="text"
                  className="input font-mono"
                  placeholder="e.g. 5432-8765-9012"
                  value={formData.owner_kyc_number}
                  onChange={e => setFormData({ ...formData, owner_kyc_number: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  Portal Login Email *
                </label>
                <input
                  type="email"
                  className="input"
                  placeholder="owner@restaurant.com"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                  Set Password *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="input pr-10"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary w-full py-4 font-black text-base shadow-xl shadow-orange-500/25"
            disabled={loading}
          >
            {loading ? 'Validating Documents & Creating Merchant Account...' : 'Submit Restaurant Registration & Verify Documents'}
          </button>
        </form>

        {/* Footer links */}
        <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2">
          <div>
            Already registered your restaurant?{' '}
            <Link to="/login" className="text-orange-400 hover:text-orange-300 font-semibold">
              Sign In to Merchant Portal
            </Link>
          </div>
          <div className="flex gap-4">
            <Link to="/register/customer" className="text-slate-400 hover:text-white">
              Customer Signup →
            </Link>
            <Link to="/register/rider" className="text-slate-400 hover:text-white">
              Rider Signup →
            </Link>
          </div>
        </div>
      </div>

      {/* Registration Success Pop-up Modal */}
      <RestaurantRegistrationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        restaurantData={{
          name: formData.restaurant_name,
          place: formData.restaurant_place,
          address: formData.restaurant_address,
          cuisine: formData.restaurant_cuisine,
          fssai: formData.fssai_license,
          gstin: formData.gstin,
          pan: formData.pan_number,
          bankName: formData.bank_name,
          accountNo: formData.bank_account_no,
          ifsc: formData.bank_ifsc,
          ownerName: formData.full_name,
          kycType: formData.owner_kyc_type,
          kycNo: formData.owner_kyc_number,
          localLicense: formData.local_trade_license
        }}
      />
    </div>
  )
}

export default RestaurantRegister
