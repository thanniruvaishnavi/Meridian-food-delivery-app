import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Flame, LogOut, User as UserIcon, Sun, Moon } from 'lucide-react'
import Notifications from './Notifications'
import { useWebSocket } from '../hooks/useWebSocket'
import { useTheme } from '../context/ThemeContext'

const NOOP = () => {}

const Navbar: React.FC = () => {
  const { user, logout, token } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  
  // Connect to WS globally to show connection status
  const { isConnected } = useWebSocket(token, NOOP)

  const isLanding = location.pathname === '/'

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-900/90 backdrop-blur-md border-b border-white/10 h-20 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-6 h-full flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-400 flex items-center justify-center shadow-lg group-hover:shadow-orange-500/30 transition-all">
              <Flame className="text-white" size={24} />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-orange-400 via-white to-slate-200">
                Meridian
              </span>
              <span className="text-[9px] uppercase tracking-widest text-orange-400 font-extrabold -mt-1">
                Food Delivery
              </span>
            </div>
          </Link>

          {/* Zomato Signature Location Selector */}
          <div className="hidden lg:flex items-center gap-2 bg-slate-800/80 border border-white/10 px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-300 shadow-sm cursor-pointer hover:border-orange-500/50 transition-colors">
            <span className="text-orange-400 text-sm">📍</span>
            <span>Jubilee Hills, Hyderabad</span>
            <span className="text-slate-500 text-[10px]">▼</span>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Theme Toggle Button (Always visible) */}
          <button
            onClick={toggleTheme}
            className={`p-2.5 rounded-xl border transition-all flex items-center gap-1.5 shadow-sm hover:scale-105 active:scale-95 ${
              theme === 'dark'
                ? 'bg-white/5 border-white/10 text-amber-300 hover:bg-white/10 hover:border-amber-400/40'
                : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200 hover:border-orange-500/40'
            }`}
            title={theme === 'dark' ? 'Switch to White Theme' : 'Switch to Dark Theme'}
            aria-label="Toggle Dark / White Theme"
          >
            {theme === 'dark' ? (
              <>
                <Sun size={18} className="text-amber-400 animate-spin-slow" />
                <span className="hidden sm:inline text-xs font-bold text-slate-300">White</span>
              </>
            ) : (
              <>
                <Moon size={18} className="text-indigo-600" />
                <span className="hidden sm:inline text-xs font-bold text-slate-800">Dark</span>
              </>
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-3 sm:gap-5">
              <div className="hidden md:flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-full border border-white/10">
                <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 live-pulse' : 'bg-red-500'}`}></div>
                <span className="text-xs font-medium text-slate-300">{isConnected ? 'Live' : 'Disconnected'}</span>
              </div>
              
              <Notifications />
              
              <div className="h-8 w-px bg-white/10"></div>
              
              <Link 
                to="/profile" 
                className="flex items-center gap-3 hover:opacity-90 transition-opacity p-1 rounded-xl hover:bg-white/5"
                title="View Profile & Settings"
              >
                <div className="hidden md:block text-right">
                  <div className="text-sm font-bold text-white flex items-center justify-end gap-1">
                    <span>{user.full_name}</span>
                  </div>
                  <div className="text-xs text-orange-400 capitalize">{user.role.replace('_', ' ')}</div>
                </div>
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-amber-500 border border-orange-400/30 flex items-center justify-center text-white font-bold shadow-md">
                  {user.full_name ? user.full_name.charAt(0).toUpperCase() : <UserIcon size={18} />}
                </div>
              </Link>
              <button 
                onClick={logout}
                className="p-2 text-slate-400 hover:text-red-400 transition-colors rounded-lg hover:bg-white/5"
                title="Logout"
              >
                <LogOut size={20} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link to="/login" className="font-semibold text-xs sm:text-sm text-slate-300 hover:text-white transition-colors">Sign In</Link>
              <Link to="/register" className="btn-primary py-2 px-4 sm:px-6 text-xs sm:text-sm">Get Started</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}

export default Navbar
