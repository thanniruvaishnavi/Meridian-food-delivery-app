import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Eye, EyeOff, Mail, Lock, User as UserIcon, Phone, Sparkles, Utensils, Shield, Heart } from 'lucide-react'
import toast from 'react-hot-toast'

const dietaryOptions = ['All', 'Pure Veg', 'Non-Veg', 'Vegan', 'Keto', 'Halal']

const CustomerRegister: React.FC = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    full_name: '',
    phone: '',
    dietary_preferences: 'All',
    allergies: '',
    role: 'customer'
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await register(formData)
      toast.success('🎉 Welcome to Meridian! Account created successfully.')
      navigate('/customer')
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to create customer account')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-container flex min-h-[calc(100vh-5rem)]">
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="glass-card w-full max-w-lg p-6 sm:p-8 animate-slide-up border border-orange-500/20">
          {/* Header */}
          <div className="text-center mb-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <Utensils size={14} /> Foodie Account
            </span>
            <h1 className="text-3xl font-extrabold text-white">Join Meridian</h1>
            <p className="text-slate-400 text-sm mt-1">Get gourmet food delivered fast with AI-powered SafeBite</p>
          </div>

          {/* Welcome Promo Badge */}
          <div className="mb-6 p-3 rounded-xl bg-gradient-to-r from-orange-500/20 to-amber-500/10 border border-orange-500/30 flex items-center gap-3">
            <Sparkles className="text-orange-400 shrink-0" size={24} />
            <div className="text-xs">
              <span className="font-bold text-white block">Welcome Offer Activated</span>
              <span className="text-slate-300">Enjoy ₹150 OFF + Free Delivery on your first 3 orders with Meridian One.</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                <input
                  type="text"
                  className="input pl-10"
                  placeholder="e.g. Vaishnavi Sharma"
                  value={formData.full_name}
                  onChange={e => setFormData({ ...formData, full_name: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input
                    type="email"
                    className="input pl-10"
                    placeholder="you@domain.com"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                  <input
                    type="tel"
                    className="input pl-10"
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input pl-10 pr-10"
                  placeholder="Create a strong password (6+ chars)"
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
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Dietary Preference */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Dietary Preference
              </label>
              <div className="grid grid-cols-3 gap-2">
                {dietaryOptions.map(opt => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setFormData({ ...formData, dietary_preferences: opt })}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all ${
                      formData.dietary_preferences === opt
                        ? 'border-orange-500 bg-orange-500/20 text-orange-300 shadow'
                        : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Allergen Guard Pre-setup */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5 flex items-center justify-between">
                <span>Allergies (SafeBite™ AI Guard)</span>
                <span className="text-[10px] text-orange-400 font-normal">Optional</span>
              </label>
              <div className="relative">
                <Shield className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                <input
                  type="text"
                  className="input pl-10 text-xs"
                  placeholder="e.g. Peanuts, Gluten, Dairy, Shellfish"
                  value={formData.allergies}
                  onChange={e => setFormData({ ...formData, allergies: e.target.value })}
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Our AI engine will automatically scan restaurant dishes and warn you of allergen risks.
              </p>
            </div>

            <button
              type="submit"
              className="btn-primary w-full py-3.5 mt-2 font-bold text-base shadow-lg shadow-orange-500/25"
              disabled={loading}
            >
              {loading ? 'Creating Your Account...' : 'Complete Customer Registration'}
            </button>
          </form>

          {/* Navigation Links */}
          <div className="mt-6 pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2">
            <div>
              Already have an account?{' '}
              <Link to="/login" className="text-orange-400 hover:text-orange-300 font-semibold">
                Sign In
              </Link>
            </div>
            <div className="flex gap-3">
              <Link to="/register/rider" className="text-slate-400 hover:text-white transition-colors">
                Register as Rider →
              </Link>
              <Link to="/register/restaurant" className="text-slate-400 hover:text-white transition-colors">
                Restaurant Partner →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Hero Visual side */}
      <div className="hidden lg:flex flex-1 relative bg-slate-900 items-center justify-center p-12 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-tr from-orange-600/20 via-slate-900 to-black z-0"></div>
        <div className="relative z-10 max-w-md text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-2xl shadow-orange-500/30">
            <Heart size={40} />
          </div>
          <h2 className="text-4xl font-extrabold text-white mb-4">Good Food, Zero Stress</h2>
          <p className="text-slate-300 text-base leading-relaxed">
            Experience next-generation food ordering. Live GPS tracking, RAG AI instant refunds, and personalized SafeBite dietary protection.
          </p>
          <div className="mt-8 grid grid-cols-2 gap-4 text-left">
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-orange-400 font-bold text-lg">30 Mins</div>
              <div className="text-slate-400 text-xs">Average Delivery Time</div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
              <div className="text-emerald-400 font-bold text-lg">100% Verified</div>
              <div className="text-slate-400 text-xs">FSSAI Certified Kitchens</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CustomerRegister
