import React, { useState, useEffect } from 'react'
import { X, CreditCard, Smartphone, Building2, Banknote, ShieldCheck, CheckCircle2, Sparkles, Tag, ArrowRight, Clock, AlertCircle } from 'lucide-react'
import { MenuItem } from '../types'

interface CartItem {
  item: MenuItem
  quantity: number
}

interface PaymentModalProps {
  isOpen: boolean
  onClose: () => void
  cart: CartItem[]
  restaurantName: string
  deliveryAddress: string
  priority: 'normal' | 'high' | 'urgent'
  onConfirmOrder: (paymentDetails: { mode: string; transactionId: string; totalPaid: number; couponApplied?: string }) => Promise<void>
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  cart,
  restaurantName,
  deliveryAddress,
  priority,
  onConfirmOrder,
}) => {
  const [paymentMode, setPaymentMode] = useState<'upi' | 'card' | 'netbanking' | 'cod'>('upi')
  const [upiSubMode, setUpiSubMode] = useState<'apps' | 'qr' | 'id'>('apps')
  const [selectedApp, setSelectedApp] = useState<'gpay' | 'phonepe' | 'paytm'>('gpay')
  const [upiId, setUpiId] = useState('')
  const [upiVerified, setUpiVerified] = useState(false)
  const [qrTimer, setQrTimer] = useState(180)

  // Card details state
  const [cardNumber, setCardNumber] = useState('4532 •••• •••• 8824')
  const [cardHolder, setCardHolder] = useState('VAISHNAVI T')
  const [cardExpiry, setCardExpiry] = useState('08/28')
  const [cardCvv, setCardCvv] = useState('842')

  // Net banking bank selection
  const [selectedBank, setSelectedBank] = useState('HDFC Bank')

  // Promo coupon
  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null)
  const [couponDiscount, setCouponDiscount] = useState(0)

  // Payment Processing states
  const [processingState, setProcessingState] = useState<'idle' | 'contacting' | 'verifying' | 'success'>('idle')
  const [transactionId, setTransactionId] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // QR timer countdown
  useEffect(() => {
    if (!isOpen || paymentMode !== 'upi' || upiSubMode !== 'qr') return
    const interval = setInterval(() => {
      setQrTimer(prev => (prev > 0 ? prev - 1 : 180))
    }, 1000)
    return () => clearInterval(interval)
  }, [isOpen, paymentMode, upiSubMode])

  if (!isOpen) return null

  // Calculations
  const itemTotal = cart.reduce((sum, c) => sum + Number(c.item.price) * c.quantity, 0)
  const deliveryFee = priority === 'urgent' ? 4.99 : priority === 'high' ? 3.49 : 2.49
  const platformFee = 1.00
  const taxes = Number((itemTotal * 0.05).toFixed(2)) // 5% GST
  const prioritySurcharge = priority === 'urgent' ? 3.00 : priority === 'high' ? 1.50 : 0
  const grossTotal = itemTotal + deliveryFee + platformFee + taxes + prioritySurcharge
  const finalPayable = Math.max(0, grossTotal - couponDiscount)

  const handleApplyCoupon = (codeToApply?: string) => {
    const code = (codeToApply || couponInput).trim().toUpperCase()
    if (code === 'WELCOME50') {
      const discount = Math.min(10, itemTotal * 0.5)
      setAppliedCoupon('WELCOME50 (50% OFF up to $10)')
      setCouponDiscount(Number(discount.toFixed(2)))
    } else if (code === 'ZOMATO20') {
      const discount = itemTotal * 0.2
      setAppliedCoupon('ZOMATO20 (20% OFF)')
      setCouponDiscount(Number(discount.toFixed(2)))
    } else if (code === 'FREEDEL') {
      setAppliedCoupon('FREEDEL (Free Delivery)')
      setCouponDiscount(deliveryFee)
    } else {
      alert('Invalid coupon code. Try WELCOME50, ZOMATO20, or FREEDEL')
    }
  }

  const handlePay = async () => {
    setIsSubmitting(true)
    const txId = 'TXN_' + Math.floor(10000000 + Math.random() * 90000000)
    setTransactionId(txId)

    // Stage 1: Contacting Payment Gateway
    setProcessingState('contacting')
    await new Promise(r => setTimeout(r, 1200))

    // Stage 2: Verifying 3D Secure / UPI Authorization
    setProcessingState('verifying')
    await new Promise(r => setTimeout(r, 1400))

    // Stage 3: Success
    setProcessingState('success')
    await new Promise(r => setTimeout(r, 1200))

    try {
      await onConfirmOrder({
        mode: paymentMode.toUpperCase(),
        transactionId: txId,
        totalPaid: Number(finalPayable.toFixed(2)),
        couponApplied: appliedCoupon || undefined,
      })
    } finally {
      setIsSubmitting(false)
      setProcessingState('idle')
    }
  }

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[92vh]">
        {/* Processing Overlay */}
        {processingState !== 'idle' && (
          <div className="absolute inset-0 z-50 bg-slate-950/95 flex flex-col items-center justify-center p-8 text-center animate-fade-in">
            {processingState === 'contacting' && (
              <div className="space-y-4">
                <div className="w-20 h-20 border-4 border-orange-500/20 border-t-orange-500 rounded-full animate-spin mx-auto"></div>
                <h3 className="text-2xl font-bold text-white">Connecting to Meridian Gateway</h3>
                <p className="text-slate-400 text-sm">Securing 256-bit encrypted bank handshake...</p>
                <div className="flex items-center justify-center gap-2 text-xs text-orange-400 font-mono">
                  <ShieldCheck size={16} /> PCI-DSS Level 1 Certified
                </div>
              </div>
            )}

            {processingState === 'verifying' && (
              <div className="space-y-4">
                <div className="w-20 h-20 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mx-auto"></div>
                <h3 className="text-2xl font-bold text-white">
                  {paymentMode === 'upi' ? 'Awaiting UPI Authorization' : 'Verifying 3D Secure / OTP'}
                </h3>
                <p className="text-slate-400 text-sm">
                  {paymentMode === 'upi'
                    ? 'Check your UPI app to approve payment of $' + finalPayable.toFixed(2)
                    : 'Validating card token with issuing bank network...'}
                </p>
                <div className="text-xs bg-slate-800 text-emerald-400 px-3 py-1.5 rounded-full inline-block font-mono">
                  Simulating Gateway Approval...
                </div>
              </div>
            )}

            {processingState === 'success' && (
              <div className="space-y-4 animate-scale-up">
                <div className="w-20 h-20 bg-emerald-500/20 border-2 border-emerald-500 text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
                  <CheckCircle2 size={48} className="animate-bounce" />
                </div>
                <h3 className="text-3xl font-extrabold text-white">Payment Authorized!</h3>
                <p className="text-slate-300">
                  Paid <span className="text-emerald-400 font-bold">${finalPayable.toFixed(2)}</span> via {paymentMode.toUpperCase()}
                </p>
                <div className="bg-slate-900 border border-emerald-500/30 p-3 rounded-xl max-w-sm mx-auto font-mono text-xs text-slate-300">
                  <div className="text-slate-500">Transaction ID</div>
                  <div className="text-white font-bold">{transactionId}</div>
                </div>
                <p className="text-xs text-slate-500">Confirming your order with kitchen...</p>
              </div>
            )}
          </div>
        )}

        {/* Left Column: Payment Methods Selection */}
        <div className="flex-1 p-6 md:p-8 overflow-y-auto border-b md:border-b-0 md:border-r border-white/10">
          <div className="flex justify-between items-center mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-orange-400">Meridian Pay</span>
              <h2 className="text-2xl font-extrabold text-white">Payment Options</h2>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg">
              <X size={20} />
            </button>
          </div>

          {/* Payment Method Tabs */}
          <div className="grid grid-cols-4 gap-2 mb-6">
            <button
              onClick={() => setPaymentMode('upi')}
              className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                paymentMode === 'upi'
                  ? 'bg-orange-500/10 border-orange-500 text-orange-400 shadow-sm'
                  : 'bg-white/5 border-white/5 text-slate-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <Smartphone size={20} />
              <span className="text-xs font-bold">UPI</span>
            </button>

            <button
              onClick={() => setPaymentMode('card')}
              className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                paymentMode === 'card'
                  ? 'bg-orange-500/10 border-orange-500 text-orange-400 shadow-sm'
                  : 'bg-white/5 border-white/5 text-slate-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <CreditCard size={20} />
              <span className="text-xs font-bold">Card</span>
            </button>

            <button
              onClick={() => setPaymentMode('netbanking')}
              className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                paymentMode === 'netbanking'
                  ? 'bg-orange-500/10 border-orange-500 text-orange-400 shadow-sm'
                  : 'bg-white/5 border-white/5 text-slate-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <Building2 size={20} />
              <span className="text-xs font-bold">Net Banking</span>
            </button>

            <button
              onClick={() => setPaymentMode('cod')}
              className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                paymentMode === 'cod'
                  ? 'bg-orange-500/10 border-orange-500 text-orange-400 shadow-sm'
                  : 'bg-white/5 border-white/5 text-slate-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <Banknote size={20} />
              <span className="text-xs font-bold">Cash/COD</span>
            </button>
          </div>

          {/* Mode 1: UPI Options */}
          {paymentMode === 'upi' && (
            <div className="space-y-4">
              <div className="flex border-b border-white/10 pb-2 text-xs font-semibold gap-4 text-slate-400">
                <button
                  onClick={() => setUpiSubMode('apps')}
                  className={`pb-1 ${upiSubMode === 'apps' ? 'text-orange-400 border-b-2 border-orange-500 font-bold' : 'hover:text-white'}`}
                >
                  Popular UPI Apps
                </button>
                <button
                  onClick={() => setUpiSubMode('qr')}
                  className={`pb-1 ${upiSubMode === 'qr' ? 'text-orange-400 border-b-2 border-orange-500 font-bold' : 'hover:text-white'}`}
                >
                  Scan Dynamic QR
                </button>
                <button
                  onClick={() => setUpiSubMode('id')}
                  className={`pb-1 ${upiSubMode === 'id' ? 'text-orange-400 border-b-2 border-orange-500 font-bold' : 'hover:text-white'}`}
                >
                  Enter UPI ID
                </button>
              </div>

              {upiSubMode === 'apps' && (
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'gpay', name: 'Google Pay', icon: '🟢', bg: 'hover:border-blue-500' },
                    { id: 'phonepe', name: 'PhonePe', icon: '🟣', bg: 'hover:border-purple-500' },
                    { id: 'paytm', name: 'Paytm UPI', icon: '🔵', bg: 'hover:border-sky-500' },
                  ].map(app => (
                    <div
                      key={app.id}
                      onClick={() => setSelectedApp(app.id as any)}
                      className={`p-4 rounded-xl border cursor-pointer text-center transition-all ${
                        selectedApp === app.id
                          ? 'bg-orange-500/20 border-orange-500 text-white shadow-md'
                          : 'bg-slate-800/60 border-white/10 text-slate-300 ' + app.bg
                      }`}
                    >
                      <div className="text-3xl mb-1">{app.icon}</div>
                      <div className="text-xs font-bold">{app.name}</div>
                      <div className="text-[10px] text-emerald-400 font-medium mt-1">Instant Pay</div>
                    </div>
                  ))}
                </div>
              )}

              {upiSubMode === 'qr' && (
                <div className="bg-slate-800/80 border border-white/10 p-5 rounded-2xl text-center space-y-3">
                  <div className="w-44 h-44 bg-white p-3 rounded-xl mx-auto shadow-xl relative overflow-hidden flex flex-col items-center justify-center">
                    {/* Simulated realistic SVG QR Code */}
                    <svg viewBox="0 0 100 100" className="w-full h-full text-slate-900 fill-current">
                      <rect width="30" height="30" fill="#0f172a" />
                      <rect x="5" y="5" width="20" height="20" fill="white" />
                      <rect x="10" y="10" width="10" height="10" fill="#0f172a" />
                      <rect x="70" width="30" height="30" fill="#0f172a" />
                      <rect x="75" y="5" width="20" height="20" fill="white" />
                      <rect x="80" y="10" width="10" height="10" fill="#0f172a" />
                      <rect y="70" width="30" height="30" fill="#0f172a" />
                      <rect x="5" y="75" width="20" height="20" fill="white" />
                      <rect x="10" y="80" width="10" height="10" fill="#0f172a" />
                      <rect x="35" y="10" width="10" height="10" fill="#0f172a" />
                      <rect x="40" y="35" width="25" height="25" fill="#ea580c" rx="4" />
                      <rect x="70" y="45" width="15" height="10" fill="#0f172a" />
                      <rect x="45" y="70" width="15" height="15" fill="#0f172a" />
                      <rect x="70" y="75" width="20" height="10" fill="#0f172a" />
                    </svg>
                    <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-orange-500 to-amber-400 shadow-glow animate-pulse"></div>
                  </div>
                  <div className="flex items-center justify-center gap-1.5 text-xs text-amber-400 font-mono">
                    <Clock size={14} /> QR Code expires in {formatTimer(qrTimer)}
                  </div>
                  <p className="text-xs text-slate-400">Scan using any UPI App (GPay, PhonePe, Paytm, CRED)</p>
                </div>
              )}

              {upiSubMode === 'id' && (
                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-slate-300">Enter Virtual Payment Address (VPA)</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g. yourname@okhdfcbank"
                      value={upiId}
                      onChange={e => {
                        setUpiId(e.target.value)
                        setUpiVerified(false)
                      }}
                      className="input flex-1 font-mono text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setUpiVerified(true)}
                      className={`btn-secondary text-xs px-4 ${upiVerified ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' : ''}`}
                    >
                      {upiVerified ? '✓ Verified' : 'Verify'}
                    </button>
                  </div>
                  {upiVerified && (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                      <CheckCircle2 size={14} /> Verified Name: Meridian Demo Customer
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Mode 2: Credit / Debit Card with Interactive Visual Card */}
          {paymentMode === 'card' && (
            <div className="space-y-4">
              {/* Virtual Card Graphic */}
              <div className="w-full h-44 rounded-2xl p-5 text-white shadow-xl relative overflow-hidden flex flex-col justify-between"
                style={{
                  background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 50%, #1e1b4b 100%)',
                  border: '1px solid rgba(255,255,255,0.15)'
                }}
              >
                <div className="flex justify-between items-center">
                  <div className="w-10 h-7 bg-amber-400/80 rounded-md shadow-inner flex items-center justify-center text-[10px] text-amber-950 font-bold">
                    CHIP
                  </div>
                  <div className="text-lg font-extrabold italic tracking-wider text-orange-400">MERIDIAN CARD</div>
                </div>
                <div className="font-mono text-lg tracking-widest text-slate-200">
                  {cardNumber || '•••• •••• •••• ••••'}
                </div>
                <div className="flex justify-between items-end text-xs">
                  <div>
                    <div className="text-[9px] uppercase tracking-wider text-slate-400">Cardholder</div>
                    <div className="font-semibold uppercase tracking-wider">{cardHolder || 'YOUR NAME'}</div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase tracking-wider text-slate-400">Expires</div>
                    <div className="font-mono font-semibold">{cardExpiry || 'MM/YY'}</div>
                  </div>
                </div>
              </div>

              {/* Card Inputs */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Card Number</label>
                  <input
                    type="text"
                    className="input font-mono text-sm"
                    value={cardNumber}
                    onChange={e => setCardNumber(e.target.value)}
                    placeholder="4532 0000 0000 8824"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">Cardholder Name</label>
                    <input
                      type="text"
                      className="input text-sm"
                      value={cardHolder}
                      onChange={e => setCardHolder(e.target.value)}
                      placeholder="NAME ON CARD"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">Expiry</label>
                      <input
                        type="text"
                        className="input font-mono text-sm text-center"
                        value={cardExpiry}
                        onChange={e => setCardExpiry(e.target.value)}
                        placeholder="MM/YY"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">CVV</label>
                      <input
                        type="password"
                        maxLength={4}
                        className="input font-mono text-sm text-center"
                        value={cardCvv}
                        onChange={e => setCardCvv(e.target.value)}
                        placeholder="•••"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Mode 3: Net Banking */}
          {paymentMode === 'netbanking' && (
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-300">Select Bank</label>
              <div className="grid grid-cols-2 gap-2.5">
                {['HDFC Bank', 'State Bank of India', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra', 'Punjab National Bank'].map(bank => (
                  <button
                    key={bank}
                    type="button"
                    onClick={() => setSelectedBank(bank)}
                    className={`p-3 rounded-xl border text-left text-xs font-semibold flex items-center justify-between transition-all ${
                      selectedBank === bank
                        ? 'bg-orange-500/20 border-orange-500 text-white'
                        : 'bg-slate-800/60 border-white/5 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span>{bank}</span>
                    {selectedBank === bank && <CheckCircle2 size={16} className="text-orange-400" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Mode 4: Cash on Delivery */}
          {paymentMode === 'cod' && (
            <div className="bg-slate-800/80 border border-white/10 p-6 rounded-2xl space-y-3 text-center">
              <Banknote size={44} className="mx-auto text-emerald-400" />
              <h3 className="text-lg font-bold text-white">Cash on Delivery (COD)</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Pay using Cash, Google Pay, PhonePe, or Cards directly to our delivery partner upon food arrival.
              </p>
              <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
                <CheckCircle2 size={14} /> Zero convenience fee
              </div>
            </div>
          )}

          {/* Security badge */}
          <div className="mt-6 flex items-center gap-2 text-[11px] text-slate-500 justify-center">
            <ShieldCheck size={14} className="text-emerald-400" />
            256-bit Bank-Grade Encryption · Instant Refund Guarantee
          </div>
        </div>

        {/* Right Column: Order Summary & Bill Breakdown */}
        <div className="w-full md:w-80 bg-slate-950/60 p-6 md:p-8 flex flex-col justify-between overflow-y-auto">
          <div>
            <div className="flex justify-between items-baseline mb-4">
              <h3 className="text-lg font-bold text-white">Bill Summary</h3>
              <span className="text-xs text-slate-400">{cart.length} items</span>
            </div>

            {/* Restaurant & Address */}
            <div className="bg-slate-900/80 p-3 rounded-xl border border-white/5 mb-4 text-xs space-y-1">
              <div className="font-bold text-white">{restaurantName}</div>
              <div className="text-slate-400 truncate">Deliver to: {deliveryAddress}</div>
            </div>

            {/* Items list */}
            <div className="space-y-2 mb-4 max-h-36 overflow-y-auto pr-1">
              {cart.map((c, i) => (
                <div key={i} className="flex justify-between items-center text-xs">
                  <span className="text-slate-300 truncate max-w-[140px]">
                    <span className="text-orange-400 font-bold mr-1">{c.quantity}x</span>
                    {c.item.name}
                  </span>
                  <span className="font-mono text-slate-200">
                    ${(Number(c.item.price) * c.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            {/* Promo Code Box */}
            <div className="mb-4">
              <div className="flex gap-1.5 mb-1.5">
                <input
                  type="text"
                  placeholder="Coupon (e.g. WELCOME50)"
                  value={couponInput}
                  onChange={e => setCouponInput(e.target.value)}
                  className="input text-xs py-2 px-3 flex-1 font-mono uppercase"
                />
                <button
                  type="button"
                  onClick={() => handleApplyCoupon()}
                  className="btn-secondary text-xs px-3 py-2"
                >
                  Apply
                </button>
              </div>

              {/* Quick coupons pills */}
              <div className="flex gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleApplyCoupon('WELCOME50')}
                  className="text-[10px] bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded-full border border-orange-500/20 font-mono"
                >
                  WELCOME50 (50% OFF)
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyCoupon('FREEDEL')}
                  className="text-[10px] bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/20 font-mono"
                >
                  FREEDEL
                </button>
              </div>

              {appliedCoupon && (
                <div className="mt-2 text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-2 rounded-lg flex items-center justify-between">
                  <span className="flex items-center gap-1 font-medium">
                    <Sparkles size={12} /> {appliedCoupon}
                  </span>
                  <button onClick={() => { setAppliedCoupon(null); setCouponDiscount(0); }} className="text-red-400 hover:text-red-300">
                    <X size={12} />
                  </button>
                </div>
              )}
            </div>

            {/* Itemized Calculations */}
            <div className="border-t border-white/10 pt-3 space-y-1.5 text-xs text-slate-400 font-medium">
              <div className="flex justify-between">
                <span>Item Total</span>
                <span className="font-mono text-slate-200">${itemTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Partner Fee</span>
                <span className="font-mono text-slate-200">${deliveryFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Platform Fee</span>
                <span className="font-mono text-slate-200">${platformFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Taxes & Restaurant GST (5%)</span>
                <span className="font-mono text-slate-200">${taxes.toFixed(2)}</span>
              </div>
              {prioritySurcharge > 0 && (
                <div className="flex justify-between text-orange-400">
                  <span>Priority Rush ({priority})</span>
                  <span className="font-mono">+${prioritySurcharge.toFixed(2)}</span>
                </div>
              )}
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Discount Savings</span>
                  <span className="font-mono">-${couponDiscount.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Checkout Action Button */}
          <div className="border-t border-white/10 pt-4 mt-4">
            <div className="flex justify-between items-baseline mb-3">
              <span className="text-xs uppercase font-bold text-slate-400">Total Payable</span>
              <span className="text-2xl font-black text-orange-400 font-mono">
                ${finalPayable.toFixed(2)}
              </span>
            </div>

            <button
              onClick={handlePay}
              disabled={isSubmitting}
              className="btn-primary w-full py-4 text-base font-bold shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 group"
            >
              <span>{paymentMode === 'cod' ? 'Place Order (Pay on Delivery)' : `Pay $${finalPayable.toFixed(2)}`}</span>
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PaymentModal
