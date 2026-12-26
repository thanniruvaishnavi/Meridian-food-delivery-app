import React, { useState, useEffect, useRef } from 'react'
import { supportAPI } from '../api/client'
import { SupportTicket, IssueCategory } from '../types'
import { Bot, User as UserIcon, Send, AlertTriangle, CheckCircle2, Sparkles, Clock, RotateCcw } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const categories: { id: IssueCategory; label: string; emoji: string }[] = [
  { id: 'missing_item', label: 'Missing Item', emoji: '📦' },
  { id: 'wrong_order', label: 'Wrong Order', emoji: '🔄' },
  { id: 'late_delivery', label: 'Late Delivery', emoji: '⏰' },
  { id: 'quality_issue', label: 'Quality Issue', emoji: '⚠️' },
  { id: 'refund_request', label: 'Refund', emoji: '💰' },
  { id: 'other', label: 'Other', emoji: '💬' },
]

interface ChatMessage {
  id: string
  ticket_id: string
  sender_id: string
  is_bot: boolean
  message: string
  created_at: string
  category?: string
  auto_resolved?: boolean
}

const SupportChat: React.FC = () => {
  const { user } = useAuth()
  const { theme } = useTheme()
  const [activeTicket, setActiveTicket] = useState<SupportTicket | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [category, setCategory] = useState<IssueCategory>('missing_item')
  const [description, setDescription] = useState('')
  const [loading, setLoading] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [chatInput, setChatInput] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  const addMessage = (msg: ChatMessage) => setMessages(prev => [...prev, msg])

  const resetChat = () => {
    setActiveTicket(null)
    setMessages([])
    setDescription('')
    setChatInput('')
  }

  const createTicket = async () => {
    if (!description.trim()) return toast.error('Please describe your issue')
    setLoading(true)
    try {
      const { data } = await supportAPI.createTicket({ category, issue_description: description })
      setActiveTicket(data)
      addMessage({
        id: `u-${Date.now()}`,
        ticket_id: data.id,
        sender_id: user?.id || '',
        is_bot: false,
        message: description,
        created_at: new Date().toISOString()
      })
      setIsTyping(true)
      setTimeout(() => {
        setIsTyping(false)
        if (data.rag_response) {
          addMessage({
            id: `b-${Date.now()}`,
            ticket_id: data.id,
            sender_id: 'meridian-ai',
            is_bot: true,
            message: data.rag_response,
            created_at: new Date().toISOString(),
            category: data.category,
            auto_resolved: data.auto_resolved
          })
        }
      }, 1000)
    } catch (err) {
      toast.error('Failed to start chat')
    } finally {
      setLoading(false)
    }
  }

  const sendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!chatInput.trim() || !activeTicket) return
    const currentInput = chatInput
    addMessage({
      id: `u-${Date.now()}`,
      ticket_id: activeTicket.id,
      sender_id: user?.id || '',
      is_bot: false,
      message: currentInput,
      created_at: new Date().toISOString()
    })
    setChatInput('')

    try {
      await supportAPI.sendMessage(activeTicket.id, { message: currentInput })
    } catch (_) {}

    if (activeTicket.status !== 'resolved' && activeTicket.status !== 'escalated') {
      setIsTyping(true)
      try {
        const { data: ragData } = await supportAPI.getRAGResponse({ issue_description: currentInput })
        setIsTyping(false)
        addMessage({
          id: `b-${Date.now()}`,
          ticket_id: activeTicket.id,
          sender_id: 'meridian-ai',
          is_bot: true,
          message: ragData.rag_response,
          created_at: new Date().toISOString(),
          category: ragData.category,
          auto_resolved: ragData.auto_resolved
        })
      } catch (_) {
        setIsTyping(false)
        addMessage({
          id: `b-fallback-${Date.now()}`,
          ticket_id: activeTicket.id,
          sender_id: 'meridian-ai',
          is_bot: true,
          message: "Thank you for the update. Our support team has logged this detail. If this is urgent, feel free to click 'Escalate' to connect with a support supervisor.",
          created_at: new Date().toISOString(),
          category: activeTicket.category,
          auto_resolved: false
        })
      }
    }
  }

  const escalateTicket = async () => {
    if (!activeTicket) return
    try {
      await supportAPI.escalate(activeTicket.id)
      setActiveTicket({ ...activeTicket, status: 'escalated' })
      addMessage({
        id: `sys-${Date.now()}`,
        ticket_id: activeTicket.id,
        sender_id: 'system',
        is_bot: true,
        message: '🔔 Escalated to human support. An agent will reach out within 2-4 hours. Ticket ID: #' + activeTicket.id.slice(0, 8),
        created_at: new Date().toISOString()
      })
      toast.success('Ticket escalated to human support')
    } catch (err) {
      toast.error('Failed to escalate')
    }
  }

  if (!activeTicket) {
    return (
      <div className="max-w-2xl mx-auto animate-slide-up">
        <div className="glass-card p-8">
          <div className="text-center mb-8">
            <div className="w-20 h-20 rounded-2xl mx-auto mb-5 flex items-center justify-center text-orange-400"
              style={{ background: 'rgba(249,115,22,0.1)', border: '1px solid rgba(249,115,22,0.2)', boxShadow: '0 0 30px rgba(249,115,22,0.15)' }}>
              <Bot size={40} />
            </div>
            <h2 className="text-3xl font-bold mb-2">Meridian AI Support</h2>
            <p className="text-slate-400 max-w-md mx-auto text-sm leading-relaxed">
              Powered by Mistral AI + ChromaDB RAG. Describe your issue and get an instant, policy-based resolution.
            </p>
            <div className="flex items-center justify-center gap-2 mt-3">
              <div className="w-2 h-2 rounded-full bg-green-500 live-pulse"></div>
              <span className="text-xs text-green-400 font-medium">AI Support Agent Online</span>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-3">Select Issue Category</label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {categories.map(c => (
                  <button key={c.id}
                    className={`p-3 rounded-xl border text-sm font-medium transition-all flex items-center gap-2 ${category === c.id ? 'border-orange-500 bg-orange-500/10 text-orange-400' : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'}`}
                    onClick={() => setCategory(c.id)}>
                    <span>{c.emoji}</span>{c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-300 mb-2">Describe what happened</label>
              <textarea className="input resize-none" style={{ minHeight: '120px' }}
                placeholder="E.g., I ordered 2 burgers from Burger Joint but only 1 arrived. Order #123456..."
                value={description} onChange={e => setDescription(e.target.value)} />
            </div>

            <button className="btn-primary w-full py-4 text-base" onClick={createTicket} disabled={loading || !description.trim()}>
              {loading ? (
                <div className="flex items-center justify-center gap-2">
                  <div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                  <span>Analyzing with AI RAG...</span>
                </div>
              ) : (
                <><Sparkles size={18} />Get AI Assistance</>
              )}
            </button>
            <p className="text-center text-xs text-slate-500">Instant policy resolutions generated via internal knowledge base</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="glass-card flex flex-col overflow-hidden animate-fade-in shadow-2xl" style={{ height: '680px', maxWidth: '800px', margin: '0 auto' }}>
      {/* Header */}
      <div className="bg-slate-900/80 backdrop-blur border-b border-white/10 p-4 flex justify-between items-center flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="relative flex-shrink-0">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-orange-400"
              style={{ background: 'rgba(249,115,22,0.15)', border: '1px solid rgba(249,115,22,0.2)' }}>
              <Bot size={20} />
            </div>
            <div className="absolute w-3 h-3 bg-green-500 rounded-full" style={{ bottom: -2, right: -2, border: '2px solid #0f172a' }}></div>
          </div>
          <div>
            <h3 className="font-bold text-sm">Meridian Support AI</h3>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>#{activeTicket.id.slice(0, 8)}</span>
              <span>·</span>
              <span className="px-2 rounded-full font-medium" style={{
                padding: '1px 8px',
                background: activeTicket.status === 'escalated' ? 'rgba(239,68,68,0.2)' : activeTicket.status === 'resolved' ? 'rgba(34,197,94,0.2)' : 'rgba(249,115,22,0.2)',
                color: activeTicket.status === 'escalated' ? '#f87171' : activeTicket.status === 'resolved' ? '#4ade80' : '#fb923c'
              }}>
                {activeTicket.status.replace(/_/g, ' ')}
              </span>
              {activeTicket.auto_resolved && (
                <span className="flex items-center gap-1 text-blue-400" style={{ fontSize: 11 }}>
                  <Sparkles size={10} />AI Resolved
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeTicket.status !== 'escalated' && activeTicket.status !== 'resolved' && (
            <button onClick={escalateTicket} className="btn-secondary text-sm py-1.5 px-3 text-orange-400 flex items-center gap-1.5"
              style={{ borderColor: 'rgba(249,115,22,0.3)', fontSize: 13 }}>
              <AlertTriangle size={14} /> Escalate
            </button>
          )}
          <button onClick={resetChat} className="btn-secondary text-sm py-1.5 px-3 text-slate-300 hover:text-white flex items-center gap-1.5"
            style={{ fontSize: 13 }} title="Start a new ticket">
            <RotateCcw size={14} /> New Issue
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5" style={{ background: theme === 'light' ? '#F4F5F7' : 'rgba(15,23,42,0.4)' }}>
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.is_bot ? 'justify-start' : 'justify-end'} animate-slide-up`}>
            <div className="flex gap-3" style={{ maxWidth: '82%', flexDirection: msg.is_bot ? 'row' : 'row-reverse' }}>
              <div className="w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center"
                style={{ alignSelf: 'flex-end', background: msg.is_bot ? (theme === 'light' ? 'rgba(234,88,12,0.1)' : 'rgba(249,115,22,0.15)') : 'rgba(59,130,246,0.15)', color: msg.is_bot ? (theme === 'light' ? '#ea580c' : '#fb923c') : '#60a5fa' }}>
                {msg.is_bot ? <Bot size={14} /> : <UserIcon size={14} />}
              </div>
              <div>
                <div className="px-4 py-3 text-sm leading-relaxed"
                  style={{
                    borderRadius: msg.is_bot ? '16px 16px 16px 4px' : '16px 16px 4px 16px',
                    background: msg.is_bot ? (theme === 'light' ? '#FFFFFF' : 'rgba(255,255,255,0.05)') : 'linear-gradient(135deg, #F97316, #FBBF24)',
                    border: msg.is_bot ? (theme === 'light' ? '1px solid #E5E7EB' : '1px solid rgba(255,255,255,0.1)') : 'none',
                    boxShadow: msg.is_bot && theme === 'light' ? '0 2px 6px rgba(0,0,0,0.04)' : 'none',
                    color: msg.is_bot ? (theme === 'light' ? '#111827' : '#cbd5e1') : 'white',
                  }}>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{msg.message}</p>
                  {msg.is_bot && msg.category && (
                    <div className="flex flex-wrap gap-2 mt-3 pt-3" style={{ borderTop: theme === 'light' ? '1px solid #E5E7EB' : '1px solid rgba(255,255,255,0.1)' }}>
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{
                        background: theme === 'light' ? '#FEF3C7' : 'rgba(249,115,22,0.1)',
                        color: theme === 'light' ? '#B45309' : '#fb923c',
                        border: theme === 'light' ? '1px solid #FDE68A' : '1px solid rgba(249,115,22,0.2)'
                      }}>
                        🏷 {msg.category.replace(/_/g, ' ')}
                      </span>
                      {msg.auto_resolved ? (
                        <span className="text-xs px-2 py-0.5 rounded-full flex items-center gap-1" style={{
                          background: theme === 'light' ? '#DCFCE7' : 'rgba(34,197,94,0.1)',
                          color: theme === 'light' ? '#15803D' : '#4ade80',
                          border: theme === 'light' ? '1px solid #BBF7D0' : '1px solid rgba(34,197,94,0.2)'
                        }}>
                          <CheckCircle2 size={10} /> Auto Resolved
                        </span>
                      ) : (
                        <span className="text-xs px-2 py-0.5 rounded-full" style={{
                          background: theme === 'light' ? '#FEF3C7' : 'rgba(245,158,11,0.1)',
                          color: theme === 'light' ? '#B45309' : '#fbbf24',
                          border: theme === 'light' ? '1px solid #FDE68A' : '1px solid rgba(245,158,11,0.2)'
                        }}>
                          ⚡ Needs Review
                        </span>
                      )}
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{
                        background: theme === 'light' ? '#F3F4F6' : 'rgba(255,255,255,0.05)',
                        color: theme === 'light' ? '#6B7280' : '#64748b'
                      }}>
                        via Meridian RAG Support
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1 mt-1" style={{ fontSize: 11, color: theme === 'light' ? '#6B7280' : '#475569', justifyContent: msg.is_bot ? 'flex-start' : 'flex-end' }}>
                  <Clock size={9} />
                  {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start animate-fade-in">
            <div className="flex gap-3" style={{ maxWidth: '82%' }}>
              <div className="w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center" style={{ alignSelf: 'flex-end', background: theme === 'light' ? 'rgba(234,88,12,0.1)' : 'rgba(249,115,22,0.15)', color: theme === 'light' ? '#ea580c' : '#fb923c' }}>
                <Bot size={14} />
              </div>
              <div className="px-5 py-4 flex items-center gap-2" style={{
                borderRadius: '16px 16px 16px 4px',
                background: theme === 'light' ? '#FFFFFF' : 'rgba(255,255,255,0.05)',
                border: theme === 'light' ? '1px solid #E5E7EB' : '1px solid rgba(255,255,255,0.1)'
              }}>
                <div className="w-2 h-2 rounded-full bg-orange-400 animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 rounded-full bg-orange-400 animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 rounded-full bg-orange-400 animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input / Resolution area */}
      {activeTicket.status === 'resolved' ? (
        <div className="p-4 flex flex-col items-center justify-center gap-3 flex-shrink-0"
          style={{ background: theme === 'light' ? '#F0FDF4' : 'rgba(34,197,94,0.08)', borderTop: theme === 'light' ? '1px solid #BBF7D0' : '1px solid rgba(34,197,94,0.2)' }}>
          <div className="flex items-center gap-2 text-green-600 font-medium">
            <CheckCircle2 size={18} />This ticket was resolved by support.
          </div>
          <button onClick={resetChat} className="btn-primary py-2 px-4 text-sm flex items-center gap-1.5">
            <RotateCcw size={14} /> Start New Inquiry
          </button>
        </div>
      ) : activeTicket.status === 'escalated' ? (
        <div className="p-4 flex flex-col items-center justify-center gap-3 flex-shrink-0"
          style={{ background: theme === 'light' ? '#FEF2F2' : 'rgba(239,68,68,0.08)', borderTop: theme === 'light' ? '1px solid #FECACA' : '1px solid rgba(239,68,68,0.2)' }}>
          <div className="flex items-center gap-2 text-red-600 font-medium">
            <AlertTriangle size={18} />Escalated to human support — an agent will review and contact you shortly.
          </div>
          <button onClick={resetChat} className="btn-secondary py-2 px-4 text-sm flex items-center gap-1.5">
            <RotateCcw size={14} /> Start Another Inquiry
          </button>
        </div>
      ) : (
        <div className="p-4 flex-shrink-0" style={{
          background: theme === 'light' ? '#FFFFFF' : 'rgba(15,23,42,0.8)',
          backdropFilter: 'blur(12px)',
          borderTop: theme === 'light' ? '1px solid #E5E7EB' : '1px solid rgba(255,255,255,0.1)'
        }}>
          {activeTicket.auto_resolved && (
            <div className="text-xs text-green-700 bg-green-500/10 px-3 py-1.5 rounded-lg mb-3 flex items-center justify-between border border-green-500/20">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={13} />
                AI automatically resolved this issue. Have more questions? Continue below.
              </span>
              <button onClick={resetChat} className="underline text-green-600 hover:text-green-800 font-medium ml-2">
                New Issue
              </button>
            </div>
          )}
          <form onSubmit={sendMessage} style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <input type="text" className="input py-3 rounded-xl" style={{
              paddingRight: 56,
              background: theme === 'light' ? '#FFFFFF' : 'rgba(0,0,0,0.3)',
              borderColor: theme === 'light' ? '#D1D5DB' : undefined,
              color: theme === 'light' ? '#111827' : undefined
            }}
              placeholder="Type a follow-up question..." value={chatInput} onChange={e => setChatInput(e.target.value)} disabled={isTyping} />
            <button type="submit" disabled={!chatInput.trim() || isTyping}
              style={{ position: 'absolute', right: 8, padding: 8, background: chatInput.trim() && !isTyping ? '#f97316' : 'rgba(249,115,22,0.3)', color: 'white', borderRadius: 8, border: 'none', cursor: chatInput.trim() && !isTyping ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}>
              {isTyping ? (
                <div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
              ) : (
                <Send size={16} />
              )}
            </button>
          </form>
          <p className="text-center mt-2" style={{ fontSize: 11, color: theme === 'light' ? '#6B7280' : '#475569' }}>
            Powered by Meridian AI Support Knowledge Base
          </p>
        </div>
      )}
    </div>
  )
}

export default SupportChat
