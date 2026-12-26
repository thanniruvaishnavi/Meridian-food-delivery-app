import React, { useState } from 'react'
import {
  ShieldCheck, AlertTriangle, Sparkles, CheckCircle2,
  ChefHat, RefreshCw, Info, HeartPulse, Search
} from 'lucide-react'
import { restaurantAPI } from '../api/client'
import toast from 'react-hot-toast'
import { SafeBiteCheckResponse } from '../types'

interface SafeBiteGuardProps {
  userAllergies?: string
  userDiet?: string
  dishName?: string
  dishDescription?: string
  compact?: boolean
}

const COMMON_ALLERGENS = ['Peanuts', 'Dairy', 'Gluten', 'Shellfish', 'Eggs', 'Soy']

export const SafeBiteGuard: React.FC<SafeBiteGuardProps> = ({
  userAllergies = 'Peanuts, Gluten',
  userDiet = 'All',
  dishName = 'Butter Chicken with Butter Naan',
  dishDescription = 'Rich creamy tomato gravy simmered with butter, cashew paste, and tender chicken chunks served with clay-oven baked refined flour naan.',
  compact = false
}) => {
  const [testDish, setTestDish] = useState(dishName)
  const [testDesc, setTestDesc] = useState(dishDescription)
  const [selectedAllergies, setSelectedAllergies] = useState<string[]>(
    userAllergies.split(',').map(s => s.trim()).filter(Boolean)
  )
  const [selectedDiet, setSelectedDiet] = useState(userDiet)
  const [result, setResult] = useState<SafeBiteCheckResponse | null>(null)
  const [loading, setLoading] = useState(false)

  const toggleAllergy = (a: string) => {
    setSelectedAllergies(prev =>
      prev.includes(a) ? prev.filter(x => x !== a) : [...prev, a]
    )
  }

  const runInspection = async () => {
    if (!testDish.trim()) {
      toast.error('Please enter a dish name to analyze')
      return
    }
    setLoading(true)
    try {
      const { data } = await restaurantAPI.checkSafeBite({
        dish_name: testDish,
        dish_description: testDesc,
        allergies: selectedAllergies,
        dietary_preferences: selectedDiet
      })
      setResult(data)
      if (data.is_safe) {
        toast.success(`SafeBite Verified: ${data.dish_name} is safe!`)
      } else {
        toast.error(`SafeBite Warning: Allergen conflict detected in ${data.dish_name}`)
      }
    } catch (err) {
      toast.error('SafeBite AI check failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`glass-card rounded-2xl border ${compact ? 'p-4 border-white/10' : 'p-6 border-emerald-500/30'} bg-gradient-to-br from-emerald-950/20 via-slate-900 to-slate-900`}>
      {/* Header Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-white font-extrabold text-base tracking-tight">Meridian SafeBite™</span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                Exclusive AI Feature
              </span>
            </div>
            <p className="text-slate-400 text-xs">
              Real-time RAG allergen & dietary intelligence engine (Feature not in Swiggy or Zomato)
            </p>
          </div>
        </div>
      </div>

      {/* Allergen Filters */}
      <div className="mb-4">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5 flex items-center gap-1.5">
          <HeartPulse size={12} className="text-emerald-400" />
          Active Allergen & Dietary Safeguards:
        </label>
        <div className="flex flex-wrap gap-1.5">
          {COMMON_ALLERGENS.map(a => {
            const isSelected = selectedAllergies.includes(a)
            return (
              <button
                key={a}
                type="button"
                onClick={() => toggleAllergy(a)}
                className={`text-xs px-2.5 py-1 rounded-full border transition-all ${
                  isSelected
                    ? 'border-red-500/50 bg-red-500/20 text-red-300 font-semibold'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10'
                }`}
              >
                {isSelected ? `⚠️ ${a}` : a}
              </button>
            )
          })}
        </div>
      </div>

      {/* Dish Inspection Input */}
      {!compact && (
        <div className="space-y-2 mb-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input
                type="text"
                className="input pl-9 text-xs"
                placeholder="Dish name (e.g. Butter Chicken, Pad Thai, Chocolate Mousse)"
                value={testDish}
                onChange={e => setTestDish(e.target.value)}
              />
            </div>
            <button
              onClick={runInspection}
              disabled={loading}
              className="btn-primary py-2 px-4 text-xs font-bold flex items-center gap-1.5 shrink-0"
            >
              {loading ? <RefreshCw className="animate-spin" size={14} /> : <Sparkles size={14} />}
              <span>Inspect with SafeBite AI</span>
            </button>
          </div>
        </div>
      )}

      {/* Inspection Results Display */}
      {result && (
        <div className="p-4 rounded-xl bg-slate-900/80 border border-white/10 space-y-3 animate-fade-in">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-2">
              {result.is_safe ? (
                <CheckCircle2 className="text-emerald-400" size={20} />
              ) : (
                <AlertTriangle className="text-amber-400" size={20} />
              )}
              <span className="font-bold text-sm text-white">{result.dish_name}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">SafeBite Score:</span>
              <span className={`px-2 py-0.5 rounded font-black text-xs ${
                result.safety_score >= 80 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                result.safety_score >= 50 ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                'bg-red-500/20 text-red-400 border border-red-500/30'
              }`}>
                {result.safety_score}% Match
              </span>
            </div>
          </div>

          {/* Warnings */}
          {result.allergen_warnings.length > 0 ? (
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-red-400 flex items-center gap-1">
                <AlertTriangle size={12} /> Detected Allergen Concerns:
              </div>
              {result.allergen_warnings.map((w, i) => (
                <div key={i} className="text-xs text-red-200 bg-red-500/10 border border-red-500/20 rounded p-2">
                  {w}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded p-2 flex items-center gap-1.5">
              <CheckCircle2 size={14} /> Zero detected allergen conflicts based on your health safeguards.
            </div>
          )}

          {/* Chef Substitutions */}
          {result.safe_substitutions.length > 0 && (
            <div className="space-y-1 pt-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                <ChefHat size={12} /> AI-Recommended Kitchen Substitutions:
              </div>
              {result.safe_substitutions.map((s, i) => (
                <div key={i} className="text-xs text-amber-200/90 bg-amber-500/10 border border-amber-500/20 rounded p-2">
                  {s}
                </div>
              ))}
            </div>
          )}

          {/* Instructions for Kitchen */}
          <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 text-xs">
            <span className="text-slate-400 block font-semibold mb-0.5">Automated Special Instructions for Chef:</span>
            <span className="text-white font-mono">{result.chef_instruction}</span>
          </div>
        </div>
      )}
    </div>
  )
}

export default SafeBiteGuard
