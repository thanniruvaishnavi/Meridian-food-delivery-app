import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Utensils, Bike, Store, ArrowRight, ShieldCheck, Zap, Heart } from 'lucide-react'

const roles = [
  {
    id: 'customer',
    path: '/register/customer',
    title: 'Food Customer',
    badge: 'Popular',
    icon: <Utensils size={32} className="text-orange-400" />,
    description: 'Order from premier restaurants with real-time GPS tracking and AI SafeBite™ allergen protection.',
    perks: ['Flat ₹150 OFF Welcome Bonus', 'Free Delivery with Meridian One', 'AI SafeBite Diet Protection'],
    action: 'Register as Customer',
    gradient: 'from-orange-500/20 to-amber-500/5',
    border: 'hover:border-orange-500/50'
  },
  {
    id: 'rider',
    path: '/register/rider',
    title: 'Delivery Rider',
    badge: 'Fast Onboarding',
    icon: <Bike size={32} className="text-amber-400" />,
    description: 'Deliver food across the city with flexible shifts, high delivery earnings, and weekly payouts.',
    perks: ['DL & Aadhaar Fast Verification', '₹10,000 Accidental Insurance', 'Weekly Payouts & Tips'],
    action: 'Register as Rider',
    gradient: 'from-amber-500/20 to-yellow-500/5',
    border: 'hover:border-amber-500/50'
  },
  {
    id: 'restaurant',
    path: '/register/restaurant',
    title: 'Restaurant Partner',
    badge: 'Merchant Program',
    icon: <Store size={32} className="text-rose-400" />,
    description: 'List your menu, manage live orders, and grow your culinary brand on the Meridian network.',
    perks: ['FSSAI & GSTIN Digital Onboarding', 'Fast Bank Settlements', 'Real-Time Order Kitchen Display'],
    action: 'Register as Restaurant',
    gradient: 'from-rose-500/20 to-orange-500/5',
    border: 'hover:border-rose-500/50'
  }
]

const Register: React.FC = () => {
  const navigate = useNavigate()

  return (
    <div className="page-container py-12 px-4 sm:px-6 max-w-7xl mx-auto flex flex-col justify-center min-h-[calc(100vh-5rem)]">
      {/* Title */}
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="inline-block px-3.5 py-1 text-xs font-bold uppercase tracking-wider bg-orange-500/10 border border-orange-500/30 text-orange-400 rounded-full mb-3">
          Separate Dedicated Onboarding
        </span>
        <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
          Choose How You Want to Join <span className="bg-clip-text text-transparent bg-gradient-to-r from-orange-400 via-amber-300 to-rose-400">Meridian</span>
        </h1>
        <p className="text-slate-400 text-sm sm:text-base mt-3">
          Select your role to access your dedicated registration page with specialized features and legal verification.
        </p>
      </div>

      {/* Role Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
        {roles.map(r => (
          <div
            key={r.id}
            onClick={() => navigate(r.path)}
            className={`glass-card p-6 lg:p-8 rounded-2xl border border-white/10 ${r.border} bg-gradient-to-b ${r.gradient} transition-all duration-300 flex flex-col justify-between cursor-pointer group hover:-translate-y-1 hover:shadow-2xl hover:shadow-orange-500/10`}
          >
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  {r.icon}
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/10 text-slate-300 border border-white/10">
                  {r.badge}
                </span>
              </div>

              <h2 className="text-2xl font-bold text-white mb-2 group-hover:text-orange-400 transition-colors">
                {r.title}
              </h2>
              <p className="text-slate-400 text-sm mb-6 leading-relaxed">
                {r.description}
              </p>

              <div className="space-y-2.5 mb-8">
                {r.perks.map((perk, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-slate-300">
                    <div className="w-1.5 h-1.5 rounded-full bg-orange-400 shrink-0"></div>
                    <span>{perk}</span>
                  </div>
                ))}
              </div>
            </div>

            <Link
              to={r.path}
              className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 text-sm font-bold group-hover:shadow-lg group-hover:shadow-orange-500/30"
            >
              <span>{r.action}</span>
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        ))}
      </div>

      {/* Bottom Sign-in Link */}
      <div className="mt-12 text-center text-sm text-slate-400">
        Already registered on Meridian?{' '}
        <Link to="/login" className="text-orange-400 hover:text-orange-300 font-semibold underline underline-offset-4">
          Sign In Here
        </Link>
      </div>
    </div>
  )
}

export default Register
