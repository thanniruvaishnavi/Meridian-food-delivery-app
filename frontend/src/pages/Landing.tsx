import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Zap, MapPin, Brain, ShieldCheck } from 'lucide-react'

const Landing: React.FC = () => {
  return (
    <div className="page-container" style={{ paddingTop: 0 }}>
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-orange-900/20 via-slate-900/80 to-slate-900"></div>
        </div>
        
        <div className="relative z-10 text-center px-4 max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-5xl md:text-7xl font-extrabold mb-6 tracking-tight">
              Intelligent Food Delivery.<br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-amber-400">
                Reimagined.
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-slate-300 mb-10 max-w-3xl mx-auto">
              Experience the next generation of food delivery powered by AI, real-time tracking, and seamless orchestration.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/register" className="btn-primary px-8 py-4 text-lg w-full sm:w-auto">
                Order Now
              </Link>
              <a href="#features" className="btn-secondary px-8 py-4 text-lg w-full sm:w-auto">
                Learn More
              </a>
            </div>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 1 }}
            className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-4"
          >
            {[
              { label: 'Orders Delivered', value: '10K+' },
              { label: 'Partner Restaurants', value: '500+' },
              { label: 'Active Riders', value: '2K+' },
              { label: 'Avg Delivery Time', value: '24m' }
            ].map((stat, i) => (
              <div key={i} className="glass-card p-4 text-center">
                <div className="text-3xl font-bold text-orange-400">{stat.value}</div>
                <div className="text-sm text-slate-400 mt-1">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 bg-slate-900/50 relative z-10">
        <div className="content-wrapper">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Why Choose Meridian?</h2>
            <p className="text-slate-400 max-w-2xl mx-auto">Built with cutting-edge technology to ensure your food arrives hot, fast, and exactly as you ordered.</p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { icon: <Brain size={32} />, title: 'AI-Powered Support', desc: 'Instant answers to your queries using advanced RAG technology.' },
              { icon: <MapPin size={32} />, title: 'Real-Time Tracking', desc: 'Watch your order arrive with sub-second WebSocket updates.' },
              { icon: <Zap size={32} />, title: 'Smart Assignment', desc: 'Orders are optimally routed to the best available delivery partners.' },
              { icon: <ShieldCheck size={32} />, title: 'Failure Recovery', desc: 'Automatic re-routing if anything goes wrong during delivery.' }
            ].map((feature, i) => (
              <motion.div 
                key={i} 
                whileHover={{ y: -10 }}
                className="glass-card p-8 flex flex-col items-center text-center"
              >
                <div className="w-16 h-16 rounded-full bg-orange-500/10 flex items-center justify-center text-orange-500 mb-6">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-slate-400 leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
      
      <footer className="py-8 border-t border-white/10 text-center text-slate-500">
        <p>© 2026 Meridian Delivery. All rights reserved.</p>
      </footer>
    </div>
  )
}

export default Landing
