import React, { useState, useEffect } from 'react'
import { adminAPI } from '../api/client'
import { SupportTicket, User, Order } from '../types'
import { useOrders } from '../hooks/useOrders'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { Activity, Users, Ticket, DollarSign, CheckCircle2, AlertCircle, TrendingUp } from 'lucide-react'
import toast from 'react-hot-toast'

interface DashboardStats {
  total_users: number
  total_orders: number
  total_tickets: number
  open_tickets: number
  auto_resolved_tickets: number
  total_revenue: number
}

const statusColors: Record<string, string> = {
  delivered: '#10B981',
  pending: '#F59E0B',
  preparing: '#F97316',
  confirmed: '#3B82F6',
  assigned: '#8B5CF6',
  picked_up: '#06B6D4',
  cancelled: '#EF4444',
  failed: '#EF4444',
  ready_for_pickup: '#EAB308',
}

const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'analytics' | 'orders' | 'tickets' | 'users'>('analytics')
  const { orders, fetchOrders } = useOrders(true)
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loadingStats, setLoadingStats] = useState(true)

  useEffect(() => { loadStats() }, [])
  useEffect(() => {
    if (activeTab === 'tickets') loadTickets()
    if (activeTab === 'users') loadUsers()
  }, [activeTab])

  const loadStats = async () => {
    setLoadingStats(true)
    try {
      const { data } = await adminAPI.getDashboard()
      setStats(data)
    } catch (err) {
      toast.error('Failed to load dashboard stats')
    } finally {
      setLoadingStats(false)
    }
  }

  const loadTickets = async () => {
    try {
      const { data } = await adminAPI.getTickets()
      setTickets(data)
    } catch (err) {
      toast.error('Failed to load tickets')
    }
  }

  const loadUsers = async () => {
    try {
      const { data } = await adminAPI.getUsers()
      setUsers(data)
    } catch (err) {
      toast.error('Failed to load users')
    }
  }

  const handleResolveTicket = async (id: string) => {
    try {
      await adminAPI.resolveTicket(id)
      toast.success('Ticket resolved')
      loadTickets()
    } catch (err) {
      toast.error('Failed to resolve ticket')
    }
  }

  // Build order status distribution from real data
  const statusDistribution = Object.entries(
    orders.reduce((acc: Record<string, number>, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1
      return acc
    }, {})
  ).map(([name, value]) => ({ name: name.replace(/_/g, ' '), value, color: statusColors[name] || '#94a3b8' }))

  // Build revenue trend from real delivered orders (group by hour or fake 7-day window)
  const revenueByDay: Record<string, number> = {}
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  orders.filter(o => o.status === 'delivered').forEach(o => {
    const d = dayNames[new Date(o.created_at).getDay()]
    revenueByDay[d] = (revenueByDay[d] || 0) + o.total_amount
  })
  const revenueData = dayNames.map(d => ({ name: d, revenue: Math.round(revenueByDay[d] || 0) }))

  const kpiCards = [
    {
      label: 'Total Revenue',
      value: `$${(stats?.total_revenue || 0).toFixed(0)}`,
      icon: <DollarSign size={22} />,
      color: 'text-green-400',
      bg: 'rgba(34,197,94,0.1)',
    },
    {
      label: 'Active Orders',
      value: orders.filter(o => !['delivered', 'cancelled', 'failed'].includes(o.status)).length,
      icon: <Activity size={22} />,
      color: 'text-orange-400',
      bg: 'rgba(249,115,22,0.1)',
    },
    {
      label: 'Open Tickets',
      value: stats?.open_tickets ?? '—',
      icon: <AlertCircle size={22} />,
      color: 'text-red-400',
      bg: 'rgba(239,68,68,0.1)',
    },
    {
      label: 'Total Users',
      value: stats?.total_users ?? '—',
      icon: <Users size={22} />,
      color: 'text-blue-400',
      bg: 'rgba(59,130,246,0.1)',
    },
  ]

  const tabs = ['analytics', 'orders', 'tickets', 'users'] as const

  return (
    <div className="page-container pb-20">
      <div className="content-wrapper pt-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-8">
          {kpiCards.map((kpi, i) => (
            <div key={i} className="glass-card p-6 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: kpi.bg }}>
                <span className={kpi.color}>{kpi.icon}</span>
              </div>
              <div>
                <div className="text-sm text-slate-400">{kpi.label}</div>
                <div className="text-2xl font-bold mt-0.5">
                  {loadingStats ? (
                    <div className="skeleton h-7 w-16 rounded"></div>
                  ) : (
                    kpi.value
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Extra stats row */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="glass-card p-4 flex items-center gap-3">
              <CheckCircle2 size={20} className="text-blue-400" />
              <div>
                <div className="text-xs text-slate-400">AI Auto-Resolved</div>
                <div className="font-bold text-blue-400">{stats.auto_resolved_tickets} tickets</div>
              </div>
            </div>
            <div className="glass-card p-4 flex items-center gap-3">
              <TrendingUp size={20} className="text-green-400" />
              <div>
                <div className="text-xs text-slate-400">Total Orders</div>
                <div className="font-bold text-green-400">{stats.total_orders}</div>
              </div>
            </div>
            <div className="glass-card p-4 flex items-center gap-3">
              <Ticket size={20} className="text-amber-400" />
              <div>
                <div className="text-xs text-slate-400">Total Support Tickets</div>
                <div className="font-bold text-amber-400">{stats.total_tickets}</div>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex space-x-2 border-b border-white/10 mb-8 overflow-x-auto">
          {tabs.map(tab => (
            <button
              key={tab}
              className={`px-6 py-4 font-medium transition-colors border-b-2 capitalize whitespace-nowrap ${
                activeTab === tab ? 'border-orange-500 text-orange-400' : 'border-transparent text-slate-400 hover:text-white'
              }`}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="animate-fade-in">
          {/* Analytics Tab */}
          {activeTab === 'analytics' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="glass-card p-6">
                <h3 className="text-lg font-bold mb-6">Revenue by Day (Delivered Orders)</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={revenueData}>
                      <XAxis dataKey="name" stroke="#94A3B8" tick={{ fontSize: 12 }} />
                      <YAxis stroke="#94A3B8" tick={{ fontSize: 12 }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#1E293B', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
                        formatter={(val: number) => [`$${val}`, 'Revenue']}
                      />
                      <Line type="monotone" dataKey="revenue" stroke="#F97316" strokeWidth={3} dot={{ r: 5, fill: '#F97316' }} activeDot={{ r: 7, fill: '#FBBF24' }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="glass-card p-6">
                <h3 className="text-lg font-bold mb-6">Order Status Distribution</h3>
                {statusDistribution.length > 0 ? (
                  <>
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={statusDistribution} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={4} dataKey="value">
                            {statusDistribution.map((entry, index) => (
                              <Cell key={index} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={{ backgroundColor: '#1E293B', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex flex-wrap justify-center gap-3 mt-4">
                      {statusDistribution.map(s => (
                        <div key={s.name} className="flex items-center gap-2 text-xs text-slate-400">
                          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }}></div>
                          {s.name} ({s.value})
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="h-56 flex items-center justify-center text-slate-500">No order data yet</div>
                )}
              </div>
            </div>
          )}

          {/* Orders Tab */}
          {activeTab === 'orders' && (
            <div className="glass-card overflow-hidden">
              <div className="p-4 border-b border-white/10 flex justify-between items-center" style={{ background: 'rgba(255,255,255,0.03)' }}>
                <h3 className="font-bold">All Orders ({orders.length})</h3>
                <button className="btn-secondary text-sm py-2 px-4" onClick={fetchOrders}>Refresh</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead style={{ background: 'rgba(0,0,0,0.2)' }}>
                    <tr>
                      <th className="p-4 text-slate-400 font-medium">Order ID</th>
                      <th className="p-4 text-slate-400 font-medium">Status</th>
                      <th className="p-4 text-slate-400 font-medium">Amount</th>
                      <th className="p-4 text-slate-400 font-medium">Time</th>
                      <th className="p-4 text-slate-400 font-medium">Priority</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(o => (
                      <tr key={o.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                        <td className="p-4 font-mono text-slate-300">#{o.id.slice(0, 8)}</td>
                        <td className="p-4"><span className={`badge badge-${o.status}`}>{o.status.replace(/_/g, ' ')}</span></td>
                        <td className="p-4 font-semibold text-orange-400">${Number(o.total_amount || 0).toFixed(2)}</td>
                        <td className="p-4 text-slate-400">{new Date(o.created_at).toLocaleString()}</td>
                        <td className="p-4">
                          {o.priority !== 'normal' && <span className="badge bg-red-500/20 text-red-400">{o.priority}</span>}
                        </td>
                      </tr>
                    ))}
                    {orders.length === 0 && (
                      <tr><td colSpan={5} className="p-12 text-center text-slate-500">No orders found</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tickets Tab */}
          {activeTab === 'tickets' && (
            <div className="space-y-4">
              {tickets.map(t => (
                <div key={t.id} className="glass-card p-6 border-l-4"
                  style={{ borderLeftColor: t.status === 'escalated' ? '#ef4444' : t.auto_resolved ? '#10b981' : '#f97316' }}>
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <h4 className="font-bold">{t.category.replace(/_/g, ' ')}</h4>
                        <span className={`badge ${
                          t.status === 'resolved' ? 'bg-green-500/20 text-green-400' :
                          t.status === 'escalated' ? 'bg-red-500/20 text-red-400' :
                          t.status === 'auto_resolved' ? 'bg-blue-500/20 text-blue-400' :
                          'bg-amber-500/20 text-amber-400'
                        }`}>
                          {t.status.replace('_', ' ')}
                        </span>
                        {t.auto_resolved && (
                          <span className="badge bg-blue-500/10 text-blue-400 border border-blue-500/20">
                            ✨ AI Auto-Resolved
                          </span>
                        )}
                      </div>
                      <p className="text-slate-300 text-sm">{t.issue_description}</p>
                    </div>
                    {t.status === 'escalated' && (
                      <button onClick={() => handleResolveTicket(t.id)} className="btn-primary text-sm py-2 px-4 ml-4 flex-shrink-0">
                        Mark Resolved
                      </button>
                    )}
                  </div>
                  {t.rag_response && (
                    <div className="mt-4 p-4 rounded-xl" style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(249,115,22,0.1)' }}>
                      <div className="text-xs text-orange-400 font-bold mb-2 flex items-center gap-1">
                        🤖 AI Response (Mistral AI + RAG):
                      </div>
                      <p className="text-sm text-slate-300 leading-relaxed">{t.rag_response}</p>
                    </div>
                  )}
                </div>
              ))}
              {tickets.length === 0 && (
                <div className="glass-card p-16 text-center">
                  <div className="text-5xl mb-4">🎉</div>
                  <h3 className="text-xl font-bold text-slate-300 mb-2">No tickets yet!</h3>
                  <p className="text-slate-500">All customer issues have been resolved.</p>
                </div>
              )}
            </div>
          )}

          {/* Users Tab */}
          {activeTab === 'users' && (
            <div className="glass-card overflow-hidden">
              <div className="p-4 border-b border-white/10" style={{ background: 'rgba(255,255,255,0.03)' }}>
                <h3 className="font-bold">All Users ({users.length})</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead style={{ background: 'rgba(0,0,0,0.2)' }}>
                    <tr>
                      <th className="p-4 text-slate-400 font-medium">Name</th>
                      <th className="p-4 text-slate-400 font-medium">Email</th>
                      <th className="p-4 text-slate-400 font-medium">Role</th>
                      <th className="p-4 text-slate-400 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                        <td className="p-4 font-medium">{u.full_name}</td>
                        <td className="p-4 text-slate-400">{u.email}</td>
                        <td className="p-4">
                          <span className="badge bg-white/10 text-slate-300 capitalize">{u.role.replace('_', ' ')}</span>
                        </td>
                        <td className="p-4">
                          <span className={`flex items-center gap-1.5 text-xs font-medium ${u.is_active ? 'text-green-400' : 'text-red-400'}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${u.is_active ? 'bg-green-500' : 'bg-red-500'}`}></span>
                            {u.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {users.length === 0 && (
                      <tr><td colSpan={4} className="p-12 text-center text-slate-500">No users found</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default AdminDashboard
