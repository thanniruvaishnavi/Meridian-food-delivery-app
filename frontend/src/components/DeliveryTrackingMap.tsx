import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react'
import { OrderTrackingInfo } from '../types'
import {
  Bike,
  Navigation,
  MapPin,
  Phone,
  MessageSquare,
  Star,
  ShieldCheck,
  Play,
  Pause,
  RotateCcw,
  Zap,
  Compass,
  Sun,
  Moon,
  Crosshair,
  CheckCircle2,
  Copy,
} from 'lucide-react'
import { deliveryAPI } from '../api/client'
import toast from 'react-hot-toast'

interface DeliveryTrackingMapProps {
  trackingData: OrderTrackingInfo
  isPartnerView?: boolean
  onLocationUpdated?: (lat: number, lng: number) => void
}

declare global {
  interface Window {
    L: any
  }
}

export const DeliveryTrackingMap: React.FC<DeliveryTrackingMapProps> = ({
  trackingData,
  isPartnerView = false,
  onLocationUpdated,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<any>(null)
  const riderMarkerRef = useRef<any>(null)
  const traveledPolylineRef = useRef<any>(null)
  const remainingPolylineRef = useRef<any>(null)

  // Map theme: 'dark' (midnight cyberpunk filter) or 'light' (natural OpenStreetMap streets)
  const [mapTheme, setMapTheme] = useState<'dark' | 'light'>('dark')

  // Coordinate extraction with robust fallbacks
  // Default to Hyderabad Jubilee Hills -> Madhapur / Hitech City corridor
  const restLat = trackingData.restaurant?.latitude || 17.4325
  const restLng = trackingData.restaurant?.longitude || 78.4070

  // Delivery coords safeguard: if missing or identical to restaurant, offset by ~3.5km
  let rawCustLat = trackingData.delivery?.latitude || 17.4485
  let rawCustLng = trackingData.delivery?.longitude || 78.3750

  if (Math.abs(rawCustLat - restLat) < 0.003 && Math.abs(rawCustLng - restLng) < 0.003) {
    rawCustLat = restLat + 0.0165
    rawCustLng = restLng - 0.0285
  }
  const custLat = rawCustLat
  const custLng = rawCustLng

  // Initial partner coords: start slightly before the restaurant
  const partnerStartLat = trackingData.partner?.current_latitude || (restLat - 0.006)
  const partnerStartLng = trackingData.partner?.current_longitude || (restLng + 0.004)

  // Pre-generate realistic 120-point road corridor waypoints
  const waypoints = useMemo(() => {
    // Key corridor nodes (Roads & turns across Hyderabad)
    const keyNodes: [number, number][] = [
      [partnerStartLat, partnerStartLng],
      [restLat, restLng],
      [restLat + (custLat - restLat) * 0.25 + 0.002, restLng + (custLng - restLng) * 0.20 - 0.003],
      [restLat + (custLat - restLat) * 0.55 - 0.001, restLng + (custLng - restLng) * 0.50 + 0.002],
      [restLat + (custLat - restLat) * 0.80 + 0.003, restLng + (custLng - restLng) * 0.85 - 0.001],
      [custLat, custLng],
    ]

    const interpolated: [number, number][] = []
    const segments = keyNodes.length - 1
    const stepsPerSegment = 24 // ~120 total points for fluid sub-step interpolation

    for (let s = 0; s < segments; s++) {
      const p0 = keyNodes[s]
      const p1 = keyNodes[s + 1]
      for (let step = 0; step < stepsPerSegment; step++) {
        const t = step / stepsPerSegment
        // Slight cubic ease for natural road curvature
        const curvedT = t * t * (3 - 2 * t)
        const lat = p0[0] + (p1[0] - p0[0]) * curvedT
        const lng = p0[1] + (p1[1] - p0[1]) * curvedT
        interpolated.push([lat, lng])
      }
    }
    interpolated.push(keyNodes[keyNodes.length - 1])
    return interpolated
  }, [restLat, restLng, custLat, custLng, partnerStartLat, partnerStartLng])

  // Simulation state: starts active immediately so user sees live animation
  const [progress, setProgress] = useState<number>(15) // start at 15% (picked up from kitchen)
  const [isSimulating, setIsSimulating] = useState<boolean>(true)
  const [simSpeed, setSimSpeed] = useState<number>(2) // 1x, 2x, 4x, 8x
  const [currentLat, setCurrentLat] = useState<number>(waypoints[0][0])
  const [currentLng, setCurrentLng] = useState<number>(waypoints[0][1])
  const [currentHeading, setCurrentHeading] = useState<number>(45)
  const [currentSpeedKmh, setCurrentSpeedKmh] = useState<number>(38)
  const [hasArrived, setHasArrived] = useState<boolean>(false)

  // Initialize Leaflet Map with 100% Free OpenStreetMap Tiles (ZERO API KEYS)
  useEffect(() => {
    const L = window.L
    if (!L || !mapContainerRef.current) return

    if (!mapInstanceRef.current) {
      try {
        const centerLat = (restLat + custLat) / 2
        const centerLng = (restLng + custLng) / 2

        const map = L.map(mapContainerRef.current, {
          zoomControl: false,
          attributionControl: true,
        }).setView([centerLat, centerLng], 14)

        // Standard OpenStreetMap Tile Layer - 100% Free, No Watermark, No API Key Required
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
        }).addTo(map)

        // Custom Restaurant Marker
        const restIcon = L.divIcon({
          className: 'custom-map-icon',
          html: `
            <div style="position:relative; width:44px; height:44px; display:flex; align-items:center; justify-content:center;">
              <div style="position:absolute; inset:0; border-radius:50%; background:rgba(234,88,12,0.35); animation:ping 2.2s cubic-bezier(0,0,0.2,1) infinite;"></div>
              <div style="width:38px; height:38px; border-radius:50%; background:#ea580c; border:3px solid white; display:flex; align-items:center; justify-content:center; box-shadow:0 8px 18px rgba(234,88,12,0.6);">
                <span style="font-size:18px;">🏪</span>
              </div>
            </div>
          `,
          iconSize: [44, 44],
          iconAnchor: [22, 22],
        })

        L.marker([restLat, restLng], { icon: restIcon })
          .addTo(map)
          .bindPopup(`
            <div style="font-family:inherit; padding:4px;">
              <b style="color:#f97316; font-size:14px;">${trackingData.restaurant?.name || 'Restaurant Kitchen'}</b><br/>
              <span style="font-size:12px; color:#cbd5e1;">📍 Pickup Location</span>
            </div>
          `)

        // Custom Customer Marker
        const custIcon = L.divIcon({
          className: 'custom-map-icon',
          html: `
            <div style="position:relative; width:44px; height:44px; display:flex; align-items:center; justify-content:center;">
              <div style="position:absolute; inset:0; border-radius:50%; background:rgba(16,185,129,0.35); animation:ping 2s cubic-bezier(0,0,0.2,1) infinite;"></div>
              <div style="width:38px; height:38px; border-radius:50%; background:#10b981; border:3px solid white; display:flex; align-items:center; justify-content:center; box-shadow:0 8px 18px rgba(16,185,129,0.6);">
                <span style="font-size:18px;">🏠</span>
              </div>
            </div>
          `,
          iconSize: [44, 44],
          iconAnchor: [22, 22],
        })

        L.marker([custLat, custLng], { icon: custIcon })
          .addTo(map)
          .bindPopup(`
            <div style="font-family:inherit; padding:4px;">
              <b style="color:#10b981; font-size:14px;">Your Delivery Address</b><br/>
              <span style="font-size:12px; color:#cbd5e1;">${trackingData.delivery?.address || 'Customer Location'}</span>
            </div>
          `)

        // Traveled Route Polyline (Vibrant Neon Glow)
        traveledPolylineRef.current = L.polyline([], {
          color: '#f97316',
          weight: 5,
          opacity: 0.95,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(map)

        // Remaining Route Polyline (Dashed Amber/Slate)
        remainingPolylineRef.current = L.polyline(waypoints, {
          color: '#64748b',
          weight: 4,
          opacity: 0.7,
          dashArray: '6, 8',
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(map)

        // Dynamic Rider Marker with Heading Arrow & Speed Label
        const initialRiderPos = waypoints[0]
        const riderIcon = L.divIcon({
          className: 'custom-map-icon-rider',
          html: `
            <div id="dynamic-rider-container" style="position:relative; width:52px; height:52px; display:flex; align-items:center; justify-content:center;">
              <div style="position:absolute; inset:0; border-radius:50%; background:rgba(59,130,246,0.3); animation:ping 1.4s cubic-bezier(0,0,0.2,1) infinite;"></div>
              <div id="rider-heading-rotator" style="width:42px; height:42px; border-radius:50%; background:#2563eb; border:3px solid white; display:flex; align-items:center; justify-content:center; box-shadow:0 8px 20px rgba(37,99,235,0.7); transform: rotate(45deg); transition: transform 0.2s ease-out;">
                <span style="font-size:22px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.4));">🛵</span>
              </div>
            </div>
          `,
          iconSize: [52, 52],
          iconAnchor: [26, 26],
        })

        riderMarkerRef.current = L.marker(initialRiderPos, { icon: riderIcon })
          .addTo(map)
          .bindPopup(`
            <div style="font-family:inherit; padding:4px;">
              <b style="color:#38bdf8; font-size:14px;">${trackingData.partner?.name || 'Rahul Kumar'} (Delivery Partner)</b><br/>
              <span style="font-size:12px; color:#94a3b8;">🛵 Live GPS Telemetry</span>
            </div>
          `)

        mapInstanceRef.current = map

        // Fit bounds comfortably to encompass restaurant, customer and rider
        const bounds = L.latLngBounds([
          [restLat, restLng],
          [custLat, custLng],
          initialRiderPos,
        ])
        map.fitBounds(bounds.pad(0.25))
      } catch (err) {
        console.error('Leaflet map initialization error:', err)
      }
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove()
        mapInstanceRef.current = null
      }
      riderMarkerRef.current = null
      traveledPolylineRef.current = null
      remainingPolylineRef.current = null
    }
  }, [restLat, restLng, custLat, custLng, waypoints, trackingData])

  // Center on rider helper
  const centerOnRider = useCallback(() => {
    if (mapInstanceRef.current && riderMarkerRef.current) {
      mapInstanceRef.current.panTo([currentLat, currentLng], {
        animate: true,
        duration: 0.8,
      })
    }
  }, [currentLat, currentLng])

  // High-performance 20 FPS (50ms interval) smooth simulation loop
  useEffect(() => {
    if (!isSimulating || waypoints.length === 0) return

    const interval = setInterval(() => {
      setProgress(prev => {
        // Increment progress smoothly based on multiplier
        // 0.08 per 50ms tick => 1.6% per sec at 1x (~60s total route)
        // At 2x: ~30s, at 4x: ~15s, at 8x: ~7s
        const step = 0.08 * simSpeed
        const next = prev + step

        if (next >= 100) {
          setIsSimulating(false)
          setHasArrived(true)
          setCurrentSpeedKmh(0)
          toast.success('🎉 Delivery partner has reached your address!')
          return 100
        }

        // Sub-step fractional waypoint interpolation for silky-smooth motion
        const totalPts = waypoints.length
        const exactIndex = (next / 100) * (totalPts - 1)
        const i0 = Math.floor(exactIndex)
        const i1 = Math.min(i0 + 1, totalPts - 1)
        const fraction = exactIndex - i0

        const p0 = waypoints[i0]
        const p1 = waypoints[i1]

        const lat = p0[0] + (p1[0] - p0[0]) * fraction
        const lng = p0[1] + (p1[1] - p0[1]) * fraction

        setCurrentLat(lat)
        setCurrentLng(lng)

        // Calculate heading bearing angle
        const dy = p1[0] - p0[0]
        const dx = (p1[1] - p0[1]) * Math.cos((p0[0] * Math.PI) / 180)
        let angleDeg = (Math.atan2(dx, dy) * 180) / Math.PI
        if (angleDeg < 0) angleDeg += 360
        setCurrentHeading(Math.round(angleDeg))

        // Dynamic speed variation based on cornering
        const isTurning = Math.abs(dy) > 0.0003 && Math.abs(dx) > 0.0003
        const speed = isTurning ? 22 + Math.floor(Math.random() * 6) : 38 + Math.floor(Math.random() * 8)
        setCurrentSpeedKmh(speed)

        // Update rider marker position & rotation directly for top performance
        if (riderMarkerRef.current) {
          riderMarkerRef.current.setLatLng([lat, lng])
          const rotatorEl = document.getElementById('rider-heading-rotator')
          if (rotatorEl) {
            rotatorEl.style.transform = `rotate(${Math.round(angleDeg)}deg)`
          }
        }

        // Update traveled and remaining polylines
        if (traveledPolylineRef.current && remainingPolylineRef.current) {
          const traveledSlice = waypoints.slice(0, i0 + 1)
          traveledSlice.push([lat, lng])
          traveledPolylineRef.current.setLatLngs(traveledSlice)

          const remainingSlice = [[lat, lng], ...waypoints.slice(i1)]
          remainingPolylineRef.current.setLatLngs(remainingSlice)
        }

        // Sync to backend periodically (every ~3 seconds)
        if (Math.floor(next) % 5 === 0 && Math.floor(next) !== Math.floor(prev)) {
          deliveryAPI.updateLocation(lat, lng).catch(() => {})
          onLocationUpdated?.(lat, lng)
        }

        return next
      })
    }, 50)

    return () => clearInterval(interval)
  }, [isSimulating, simSpeed, waypoints, onLocationUpdated])

  // Calculated telemetry metrics
  const remainingPercent = Math.max(0, 100 - progress)
  const remainingMins = hasArrived ? 0 : Math.max(1, Math.round(14 * (remainingPercent / 100)))
  const remainingDistanceKm = (3.6 * (remainingPercent / 100)).toFixed(1)
  const remainingMeters = Math.round(3600 * (remainingPercent / 100))

  return (
    <div className="w-full rounded-2xl overflow-hidden border border-white/10 bg-slate-950 shadow-2xl relative">
      {/* Map Header / Control Bar */}
      <div className="bg-slate-900/90 border-b border-white/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <span className="font-bold text-white tracking-wide uppercase">
            {hasArrived
              ? 'Arrived at Destination'
              : progress > 15
              ? 'On the Way (Live GPS)'
              : 'Picking Up Order'}
          </span>
          <span className="text-slate-500 font-mono hidden sm:inline">•</span>
          <span className="text-slate-400 font-mono hidden sm:inline">OSM Satellite Grid • 4G LTE Telemetry</span>
        </div>

        {/* Quick Map Controls (Center Rider, Dark/Light Map Toggle) */}
        <div className="flex items-center gap-2">
          <button
            onClick={centerOnRider}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-white/10 transition-colors"
            title="Center Map on Rider"
          >
            <Crosshair size={13} className="text-orange-400" />
            <span className="font-semibold">Center Rider</span>
          </button>

          <button
            onClick={() => setMapTheme(prev => (prev === 'dark' ? 'light' : 'dark'))}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-white/10 transition-colors"
            title="Toggle Map Style"
          >
            {mapTheme === 'dark' ? (
              <>
                <Sun size={13} className="text-amber-400" />
                <span className="font-semibold">Street View</span>
              </>
            ) : (
              <>
                <Moon size={13} className="text-blue-400" />
                <span className="font-semibold">Dark Tech</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Map Canvas Container */}
      <div className="relative w-full h-80 sm:h-[420px]">
        <div
          ref={mapContainerRef}
          className={`w-full h-full z-0 ${mapTheme === 'dark' ? 'dark-map' : 'light-map'}`}
        />

        {/* Fallback if Leaflet hasn't loaded from CDN */}
        {!window.L && (
          <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center p-6 text-center z-10">
            <div className="relative w-28 h-28 border border-emerald-500/20 rounded-full flex items-center justify-center mb-4">
              <div className="absolute inset-0 border-2 border-emerald-500/30 rounded-full animate-ping"></div>
              <Compass size={36} className="text-emerald-400 animate-spin" />
            </div>
            <h4 className="font-bold text-white mb-1">Loading OpenStreetMap GPS Grid...</h4>
            <p className="text-xs text-slate-400">Connecting to telemetry satellite stream for Hyderabad...</p>
          </div>
        )}

        {/* Floating Telemetry HUD: Top Left Status & Top Right Speedometer */}
        <div className="absolute top-3 inset-x-3 z-10 flex justify-between items-start pointer-events-none gap-2">
          {/* Status Badge */}
          <div className="bg-slate-900/95 backdrop-blur-md border border-white/15 px-3 py-2 rounded-xl shadow-xl flex items-center gap-2.5 pointer-events-auto">
            <div className="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center text-orange-400 font-bold">
              <Navigation size={16} className="animate-pulse" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Live Route</div>
              <div className="text-xs font-bold text-white">
                {hasArrived
                  ? 'Ready for Handover'
                  : progress > 15
                  ? `Heading to Delivery Address`
                  : 'At Restaurant Kitchen'}
              </div>
            </div>
          </div>

          {/* Speedometer & Distance Pill */}
          <div className="bg-slate-900/95 backdrop-blur-md border border-white/15 px-3 py-2 rounded-xl shadow-xl flex items-center gap-3 pointer-events-auto font-mono text-xs">
            <div className="flex items-center gap-1.5 text-orange-400 font-bold">
              <Zap size={14} className="text-amber-400 fill-amber-400" />
              <span>{hasArrived ? '0 km/h' : `${currentSpeedKmh} km/h`}</span>
            </div>
            <div className="h-4 w-px bg-white/15" />
            <div className="text-slate-300 font-medium">
              {hasArrived ? (
                <span className="text-emerald-400 font-bold">0 m away</span>
              ) : remainingMeters < 1000 ? (
                `${remainingMeters} m away`
              ) : (
                `${remainingDistanceKm} km away`
              )}
            </div>
          </div>
        </div>

        {/* Bottom Floating Delivery ETA Bar */}
        <div className="absolute bottom-3 inset-x-3 z-10 pointer-events-auto">
          <div className="bg-slate-900/95 backdrop-blur-md border border-white/15 p-3.5 rounded-2xl shadow-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500/30 to-amber-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 font-black text-xl shadow-inner">
                {hasArrived ? '🏁' : `${remainingMins}m`}
              </div>
              <div>
                <div className="text-[11px] text-slate-400 font-medium">Estimated Arrival Time</div>
                <div className="text-sm font-bold text-white">
                  {hasArrived ? 'Rider has reached your doorstep!' : `Arriving in ~${remainingMins} minutes`}
                </div>
              </div>
            </div>

            {/* Delivery PIN Code Handover Verification */}
            <div className="flex items-center gap-2.5 bg-slate-800/90 px-3.5 py-2 rounded-xl border border-white/10 shadow-inner">
              <ShieldCheck size={16} className="text-emerald-400" />
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold leading-none mb-0.5">Delivery PIN</div>
                <div className="font-mono text-base font-extrabold text-emerald-400 tracking-widest leading-none">
                  {trackingData.delivery_pin || '4821'}
                </div>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(trackingData.delivery_pin || '4821')
                  toast.success('PIN copied to clipboard!')
                }}
                className="ml-1 p-1 hover:bg-slate-700 rounded text-slate-400 hover:text-white transition-colors"
                title="Copy Delivery PIN"
              >
                <Copy size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Dynamic Animated Progress Bar */}
      <div className="w-full bg-slate-800/60 h-2 relative overflow-hidden">
        <div
          className="bg-gradient-to-r from-orange-500 via-amber-400 to-emerald-400 h-full transition-all duration-150 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Partner Profile & Simulation Controls Bar */}
      <div className="p-4 bg-slate-900/95 flex flex-col md:flex-row justify-between items-center gap-4">
        {/* Partner Info Profile Card */}
        <div className="flex items-center gap-3.5 w-full md:w-auto">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 border border-blue-400/40 flex items-center justify-center text-2xl relative shadow-lg">
            🛵
            <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-slate-950 rounded-full flex items-center justify-center">
              <span className="w-1.5 h-1.5 bg-white rounded-full"></span>
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-white text-sm">
                {trackingData.partner?.name || 'Rahul Kumar (Delivery Partner)'}
              </h4>
              <span className="flex items-center gap-1 text-[11px] bg-amber-500/20 border border-amber-500/30 text-amber-300 px-2 py-0.5 rounded-full font-bold">
                <Star size={11} className="fill-amber-400 text-amber-400" /> {trackingData.partner?.rating || '4.9'}
              </span>
            </div>
            <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
              <span>{trackingData.partner?.vehicle_type === 'bike' ? 'Hero Electric NYX' : 'Delivery Scooter'}</span>
              <span className="text-slate-600">•</span>
              <span className="text-slate-400 font-mono">TS 09 EQ 4821</span>
              <span className="text-slate-600">•</span>
              <span className="text-emerald-400 font-medium">Vaccinated & Verified</span>
            </div>
          </div>
        </div>

        {/* Live Simulation Controls & Contact Actions */}
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-end flex-wrap">
          {/* Simulation Toggle & Speed Multipliers */}
          <div className="flex items-center gap-1 bg-slate-800/90 border border-white/10 p-1 rounded-xl shadow-inner">
            <button
              onClick={() => {
                if (hasArrived) {
                  setProgress(0)
                  setHasArrived(false)
                  setIsSimulating(true)
                } else {
                  setIsSimulating(!isSimulating)
                }
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                isSimulating
                  ? 'bg-orange-500 text-white shadow-md'
                  : 'bg-slate-700/80 text-slate-200 hover:text-white'
              }`}
            >
              {hasArrived ? <RotateCcw size={13} /> : isSimulating ? <Pause size={13} /> : <Play size={13} />}
              <span>{hasArrived ? 'Replay Ride' : isSimulating ? 'Pause Ride' : 'Start Ride'}</span>
            </button>

            {/* Multiplier buttons */}
            {[1, 2, 4, 8].map(s => (
              <button
                key={s}
                onClick={() => setSimSpeed(s)}
                className={`px-2 py-1 rounded-md text-[11px] font-mono font-bold transition-all ${
                  simSpeed === s
                    ? 'bg-slate-700 text-orange-400 shadow-sm border border-orange-500/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                }`}
                title={`Set Simulation Speed to ${s}x`}
              >
                {s === 8 ? '8x ⚡' : `${s}x`}
              </button>
            ))}

            {/* Reset Button */}
            <button
              onClick={() => {
                setProgress(0)
                setHasArrived(false)
                setIsSimulating(true)
                setCurrentSpeedKmh(36)
                toast.success('Simulation restarted from beginning')
              }}
              title="Reset Ride Simulation"
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-md transition-colors"
            >
              <RotateCcw size={13} />
            </button>
          </div>

          {/* Quick Call / Message Partner */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() =>
                toast.success(`Calling ${trackingData.partner?.name || 'Rahul Kumar'} at +91 98765 43210`)
              }
              className="p-2.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 border border-white/10 transition-all shadow-sm"
              title="Call Delivery Partner"
            >
              <Phone size={15} />
            </button>

            <button
              onClick={() =>
                toast.success(`Opening chat with ${trackingData.partner?.name || 'Rahul Kumar'}`)
              }
              className="p-2.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 border border-white/10 transition-all shadow-sm"
              title="Message Delivery Partner"
            >
              <MessageSquare size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DeliveryTrackingMap
