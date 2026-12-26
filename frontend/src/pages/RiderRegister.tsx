import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  Bike, Eye, EyeOff, Mail, Lock, User as UserIcon, Phone,
  FileCheck2, CreditCard, Shield, MapPin, Zap, AlertCircle
} from 'lucide-react'
import toast from 'react-hot-toast'

const vehicleOptions = [
  { id: 'Bike', label: 'Motorcycle / Bike', desc: 'Fastest delivery range' },
  { id: 'EV Scooter', label: 'Electric Scooter (EV)', desc: 'Eco-friendly & low cost' },
  { id: 'Bicycle', label: 'Bicycle', desc: 'Short-range city deliveries' }
]

const RiderRegister: React.FC = () => {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    role: 'delivery_partner',
    vehicle_type: 'Bike',
    vehicle_number: '',
    driving_license_no: '',
    aadhaar_no: '',
    emergency_contact: '',
    city: 'Hyderabad - Jubilee Hills'
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate Aadhaar (12 digits)
    const cleanAadhaar = formData.aadhaar_no.replace(/\D/g, '')
    if (cleanAadhaar.length < 12) {
      toast.error('Please enter a valid 12-digit Aadhaar Card number')
      return
    }

    // Validate Driving License
    if (formData.vehicle_type !== 'Bicycle' && !formData.driving_license_no.trim()) {
      toast.error('Driving License number is mandatory for motor vehicles')
      return
    }

    setLoading(true)
    try {
      await register(formData)
      toast.success('🎉 Rider Account & Partner Profile Created Successfully!')
      navigate('/delivery')
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to register rider')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-container flex min-h-[calc(100vh-5rem)]">
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="glass-card w-full max-w-2xl p-6 sm:p-8 animate-slide-up border border-orange-500/30">
          {/* Header */}
          <div className="text-center mb-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold uppercase tracking-wider mb-2">
              <Bike size={14} /> Meridian Delivery Fleet
            </span>
            <h1 className="text-3xl font-extrabold text-white">Rider Registration</h1>
            <p className="text-slate-400 text-sm mt-1">Deliver food, earn weekly incentives, and work on your own schedule</p>
          </div>

          {/* Perks banner */}
          <div className="mb-6 p-3.5 rounded-xl bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-slate-900 border border-amber-500/30 flex items-center gap-3">
            <Zap className="text-amber-400 shrink-0" size={24} />
            <div className="text-xs">
              <span className="font-bold text-white block">Fast-Track Verification & Perks</span>
              <span className="text-slate-300">₹10,000 accidental insurance + ₹500 joining bonus after your first 15 successful deliveries.</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Personal Details */}
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <UserIcon size={14} className="text-orange-400" /> 1. Personal & Contact Info
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                    Full Name (As on Aadhaar) *
                  </label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. Ramesh Kumar"
                    value={formData.full_name}
                    onChange={e => setFormData({ ...formData, full_name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                    Mobile Phone *
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                    <input
                      type="tel"
                      className="input pl-9"
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={e => setFormData({ ...formData, phone: e.target.value })}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                    <input
                      type="email"
                      className="input pl-9"
                      placeholder="rider@example.com"
                      value={formData.email}
                      onChange={e => setFormData({ ...formData, email: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                    Password *
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="input pl-9 pr-9"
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

            {/* Mandatory Identity Verification (DL & Aadhaar) */}
            <div className="space-y-3 pt-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <FileCheck2 size={14} className="text-orange-400" /> 2. Mandatory Verification Documents
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1 flex items-center justify-between">
                    <span>Driving License No. *</span>
                    <span className="text-[10px] text-orange-400 font-normal">State RTO</span>
                  </label>
                  <input
                    type="text"
                    className="input uppercase font-mono text-sm"
                    placeholder="e.g. DL-0420110012345"
                    value={formData.driving_license_no}
                    onChange={e => setFormData({ ...formData, driving_license_no: e.target.value.toUpperCase() })}
                    required={formData.vehicle_type !== 'Bicycle'}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1 flex items-center justify-between">
                    <span>Aadhaar Card No. *</span>
                    <span className="text-[10px] text-emerald-400 font-normal">12-Digit UIDAI</span>
                  </label>
                  <input
                    type="text"
                    className="input font-mono text-sm"
                    placeholder="XXXX-XXXX-XXXX"
                    maxLength={14}
                    value={formData.aadhaar_no}
                    onChange={e => {
                      // format with dashes
                      const v = e.target.value.replace(/\D/g, '').slice(0, 12)
                      const formatted = v.replace(/(\d{4})(\d{4})?(\d{4})?/, (_, a, b, c) => [a, b, c].filter(Boolean).join('-'))
                      setFormData({ ...formData, aadhaar_no: formatted })
                    }}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Vehicle & Operational Info */}
            <div className="space-y-3 pt-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <Bike size={14} className="text-orange-400" /> 3. Vehicle & Operational Zone
              </h2>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                  Select Vehicle Type *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {vehicleOptions.map(v => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, vehicle_type: v.id })}
                      className={`p-3 rounded-xl text-left border transition-all ${
                        formData.vehicle_type === v.id
                          ? 'border-orange-500 bg-orange-500/15 text-orange-300 shadow'
                          : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                      }`}
                    >
                      <div className="font-bold text-xs">{v.label}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{v.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                    Vehicle Number / Plate
                  </label>
                  <input
                    type="text"
                    className="input uppercase font-mono text-xs"
                    placeholder="TS 09 AB 1234"
                    value={formData.vehicle_number}
                    onChange={e => setFormData({ ...formData, vehicle_number: e.target.value.toUpperCase() })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                    Operating City / Zone
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={14} />
                    <input
                      type="text"
                      className="input pl-8 text-xs"
                      placeholder="e.g. Hyderabad - Jubilee Hills"
                      value={formData.city}
                      onChange={e => setFormData({ ...formData, city: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                    Emergency Contact Phone *
                  </label>
                  <input
                    type="tel"
                    className="input text-xs"
                    placeholder="+91 99887 76655"
                    value={formData.emergency_contact}
                    onChange={e => setFormData({ ...formData, emergency_contact: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary w-full py-3.5 mt-4 font-bold text-base shadow-lg shadow-orange-500/25"
              disabled={loading}
            >
              {loading ? 'Submitting Application & Verifying...' : 'Submit Rider Registration & Start Delivering'}
            </button>
          </form>

          {/* Navigation Links */}
          <div className="mt-6 pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2">
            <div>
              Already a delivery partner?{' '}
              <Link to="/login" className="text-orange-400 hover:text-orange-300 font-semibold">
                Sign In
              </Link>
            </div>
            <div className="flex gap-3">
              <Link to="/register/customer" className="text-slate-400 hover:text-white transition-colors">
                Order Food (Customer) →
              </Link>
              <Link to="/register/restaurant" className="text-slate-400 hover:text-white transition-colors">
                Register Restaurant →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default RiderRegister
