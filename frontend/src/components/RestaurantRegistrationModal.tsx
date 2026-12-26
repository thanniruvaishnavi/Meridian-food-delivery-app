import React from 'react'
import { CheckCircle2, ShieldCheck, MapPin, ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

interface RestaurantModalProps {
  isOpen: boolean
  onClose: () => void
  restaurantData: {
    name: string
    place?: string
    address?: string
    cuisine?: string
    fssai?: string
    gstin?: string
    pan?: string
    bankName?: string
    accountNo?: string
    ifsc?: string
    ownerName?: string
    kycType?: string
    kycNo?: string
    localLicense?: string
  }
}

export const RestaurantRegistrationModal: React.FC<RestaurantModalProps> = ({
  isOpen,
  onClose,
  restaurantData
}) => {
  const navigate = useNavigate()

  if (!isOpen) return null

  const handleGoToDashboard = () => {
    onClose()
    navigate('/restaurant')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="glass-card w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 md:p-8 border border-orange-500/30 rounded-2xl shadow-2xl relative">
        {/* Celebration Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <CheckCircle2 size={36} />
          </div>
          <span className="inline-block px-3 py-1 text-xs font-bold uppercase tracking-wider bg-orange-500/20 text-orange-400 border border-orange-500/30 rounded-full mb-2">
            Onboarding Completed
          </span>
          <h2 className="text-2xl md:text-3xl font-black text-white">
            Restaurant Successfully Registered!
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Welcome to <span className="text-orange-400 font-bold">{restaurantData.name || 'Your Restaurant'}</span>. Your documents have been digitally logged and verified for merchant listing.
          </p>
        </div>

        {/* Location & Place Badge */}
        <div className="bg-slate-800/80 rounded-xl p-4 border border-white/10 mb-6 flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400 shrink-0">
            <MapPin size={22} />
          </div>
          <div className="flex-1">
            <div className="text-xs uppercase tracking-wider text-slate-400 font-bold">Outlet Location & Place</div>
            <div className="text-white font-bold text-base">{restaurantData.place || 'Jubilee Hills, Hyderabad'}</div>
            <div className="text-slate-400 text-xs mt-0.5">{restaurantData.address || 'Road 36, Hyderabad, Telangana'}</div>
          </div>
          <span className="px-2 py-1 bg-green-500/10 text-green-400 text-xs font-semibold rounded border border-green-500/20 shrink-0">
            Zone Active
          </span>
        </div>

        {/* Mandatory Legal & Tax Verification Checklist (From Screenshot 1) */}
        <div className="space-y-3 mb-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <ShieldCheck size={16} className="text-orange-400" />
            Mandatory Legal & Tax Document Approvals
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            {/* FSSAI */}
            <div className="p-3 rounded-lg bg-slate-900/60 border border-white/10 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-400">FSSAI License (14-Digit)</div>
                <div className="font-mono text-xs font-bold text-white mt-0.5">
                  {restaurantData.fssai || '11523000001234'}
                </div>
              </div>
              <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                Verified
              </span>
            </div>

            {/* GSTIN */}
            <div className="p-3 rounded-lg bg-slate-900/60 border border-white/10 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-400">GST Registration (GSTIN)</div>
                <div className="font-mono text-xs font-bold text-white mt-0.5">
                  {restaurantData.gstin || '36AABCU9603R1ZM'}
                </div>
              </div>
              <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                TCS Ready
              </span>
            </div>

            {/* PAN Card */}
            <div className="p-3 rounded-lg bg-slate-900/60 border border-white/10 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-400">Business / Owner PAN</div>
                <div className="font-mono text-xs font-bold text-white mt-0.5">
                  {restaurantData.pan || 'ABCDE1234F'}
                </div>
              </div>
              <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                Linked
              </span>
            </div>

            {/* Bank Settlements */}
            <div className="p-3 rounded-lg bg-slate-900/60 border border-white/10 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-400">Bank Account Settlement</div>
                <div className="font-mono text-xs font-bold text-white mt-0.5">
                  {restaurantData.bankName || 'HDFC Bank'} •••• {restaurantData.accountNo ? restaurantData.accountNo.slice(-4) : '5678'}
                </div>
              </div>
              <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                Active
              </span>
            </div>

            {/* Local License */}
            <div className="p-3 rounded-lg bg-slate-900/60 border border-white/10 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-400">Trade / Municipal License</div>
                <div className="font-mono text-xs font-bold text-white mt-0.5">
                  {restaurantData.localLicense || 'GHMC-EST-2024-8841'}
                </div>
              </div>
              <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                Approved
              </span>
            </div>

            {/* Owner KYC */}
            <div className="p-3 rounded-lg bg-slate-900/60 border border-white/10 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-400">Owner Identity ({restaurantData.kycType || 'Aadhaar'})</div>
                <div className="font-mono text-xs font-bold text-white mt-0.5">
                  {restaurantData.kycNo ? `••••-••••-${restaurantData.kycNo.slice(-4)}` : '••••-••••-9012'}
                </div>
              </div>
              <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                KYC Passed
              </span>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            onClick={handleGoToDashboard}
            className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 text-base font-bold shadow-lg shadow-orange-500/20"
          >
            <span>Enter Restaurant Dashboard</span>
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}

export default RestaurantRegistrationModal
