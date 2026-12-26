import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Eye, EyeOff, Mail, Lock } from 'lucide-react'
import toast from 'react-hot-toast'

const Login: React.FC = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login({ email, password })
      toast.success('Logged in successfully!')
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to login')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-container flex" style={{ paddingTop: 0 }}>
      <div className="hidden lg:flex flex-1 relative overflow-hidden bg-slate-900 items-center justify-center">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-600/20 to-slate-900 z-0"></div>
        <div className="relative z-10 p-12 text-center max-w-lg">
          <h2 className="text-4xl font-bold mb-6">Welcome Back</h2>
          <p className="text-xl text-slate-400">Sign in to continue orchestrating seamless food deliveries with Meridian.</p>
        </div>
      </div>
      
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="glass-card w-full max-w-md p-8 animate-slide-up">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2">Sign In</h1>
            <p className="text-slate-400">Enter your credentials to access your account</p>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
                <input
                  type="email"
                  className="input pl-10"
                  placeholder="you@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input pl-10 pr-10"
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>
            
            <button type="submit" className="btn-primary w-full py-3.5 mt-4 font-bold text-base shadow-lg shadow-orange-500/25" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Quick Demo Access Buttons */}
          <div className="mt-6 pt-6 border-t border-white/10">
            <div className="text-[11px] uppercase tracking-wider text-slate-400 font-extrabold text-center mb-3">
              ⚡ 1-Click Instant Demo Login
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => { setEmail('customer1@test.com'); setPassword('test123'); login({ email: 'customer1@test.com', password: 'test123' }) }}
                className="p-2.5 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 text-orange-400 text-xs font-bold text-left transition-all flex items-center gap-2"
              >
                <span className="text-lg">👤</span>
                <div>
                  <div className="text-white text-xs">Customer</div>
                  <div className="text-[10px] text-orange-300">customer1@test.com</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => { setEmail('partner1@test.com'); setPassword('test123'); login({ email: 'partner1@test.com', password: 'test123' }) }}
                className="p-2.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 text-xs font-bold text-left transition-all flex items-center gap-2"
              >
                <span className="text-lg">🛵</span>
                <div>
                  <div className="text-white text-xs">Rider Partner</div>
                  <div className="text-[10px] text-blue-300">partner1@test.com</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => { setEmail('restaurant1@test.com'); setPassword('test123'); login({ email: 'restaurant1@test.com', password: 'test123' }) }}
                className="p-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold text-left transition-all flex items-center gap-2"
              >
                <span className="text-lg">🏪</span>
                <div>
                  <div className="text-white text-xs">Restaurant</div>
                  <div className="text-[10px] text-emerald-300">Pizza Palace</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => { setEmail('admin@meridian.com'); setPassword('admin123'); login({ email: 'admin@meridian.com', password: 'admin123' }) }}
                className="p-2.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 text-purple-400 text-xs font-bold text-left transition-all flex items-center gap-2"
              >
                <span className="text-lg">🛡️</span>
                <div>
                  <div className="text-white text-xs">Admin</div>
                  <div className="text-[10px] text-purple-300">admin@meridian</div>
                </div>
              </button>
            </div>
          </div>
          
          <div className="mt-6 text-center text-slate-400 text-sm">
            Don't have an account? <Link to="/register" className="text-orange-400 hover:text-orange-300 font-medium">Create one</Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login
