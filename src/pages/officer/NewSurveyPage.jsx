import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  MapPin,
  Navigation,
  RefreshCw,
  Send,
} from 'lucide-react'
import { AppShell } from '../../components/layout/AppShell'
import { MiniLocationMap } from '../../components/maps/MiniLocationMap'
import { useGeolocation } from '../../hooks/useGeolocation'
import { officerApi } from '../../services/api'
import { reverseGeocode } from '../../services/geocode'
import { formatDateTime } from '../../utils/formatters'

const INITIAL_FORM = {
  farmer_name: '',
  mobile_number: '',
  crop_or_category: '',
  land_area_acres: '',
  notes: '',
}

const EMPTY_ADDRESS = {
  address: '',
  village: '',
  district: '',
  state: '',
}

export function NewSurveyPage() {
  const [form, setForm] = useState(INITIAL_FORM)
  const [detectedAddress, setDetectedAddress] = useState(EMPTY_ADDRESS)
  const [geocoding, setGeocoding] = useState(false)
  const [geocodeError, setGeocodeError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [submittedSurvey, setSubmittedSurvey] = useState(null)

  const detectAddressFromCoords = useCallback(async (lat, lng) => {
    setGeocoding(true)
    setGeocodeError(null)
    try {
      const resolved = await reverseGeocode(lat, lng)
      setDetectedAddress(resolved)
      return resolved
    } catch {
      setDetectedAddress(EMPTY_ADDRESS)
      setGeocodeError(
        'Could not auto-detect address details from GPS coordinates. Please check your internet connection and retry.',
      )
      return null
    } finally {
      setGeocoding(false)
    }
  }, [])

  const { status: gpsStatus, coords, error: gpsError, requestLocation } = useGeolocation({
    onLocationCaptured: (captured) => {
      detectAddressFromCoords(captured.latitude, captured.longitude)
    },
  })

  useEffect(() => {
    requestLocation().catch(() => {})
  }, [requestLocation])

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
  }

  const hasValidAddress = Boolean(
    detectedAddress.address &&
      detectedAddress.village &&
      detectedAddress.district &&
      detectedAddress.state,
  )

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSubmittedSurvey(null)

    let activeCoords = coords
    if (!activeCoords) {
      try {
        activeCoords = await requestLocation()
      } catch (geoErr) {
        setError(geoErr.message || 'GPS coordinates are required to submit a survey.')
        return
      }
    }

    let activeAddress = detectedAddress
    if (!hasValidAddress) {
      const resolved = await detectAddressFromCoords(activeCoords.latitude, activeCoords.longitude)
      if (!resolved) {
        setError('Auto-detected address is required before submitting this survey.')
        return
      }
      activeAddress = resolved
    }

    setSubmitting(true)
    try {
      const payload = {
        farmer_name: form.farmer_name.trim(),
        mobile_number: form.mobile_number.trim(),
        address: activeAddress.address,
        village: activeAddress.village,
        district: activeAddress.district,
        state: activeAddress.state,
        crop_or_category: form.crop_or_category.trim() || null,
        land_area_acres: form.land_area_acres ? Number(form.land_area_acres) : null,
        notes: form.notes.trim() || null,
        latitude: activeCoords.latitude,
        longitude: activeCoords.longitude,
        accuracy_meters: activeCoords.accuracy ?? null,
      }
      const created = await officerApi.createSurvey(payload)
      setSubmittedSurvey(created)
      setForm(INITIAL_FORM)
    } catch (err) {
      const detail = err?.response?.data?.detail
      setError(
        typeof detail === 'string'
          ? detail
          : 'Failed to submit survey. Please check all required fields.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppShell
      title="Collect Farmer / Customer Survey"
      subtitle="GPS coordinates and address details are auto-detected and locked (IST — Asia/Kolkata)"
    >
      <div className="mx-auto max-w-3xl space-y-6">
        {submittedSurvey && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 shadow-sm">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <p className="text-sm font-semibold">
                    Survey #{submittedSurvey.id} saved for {submittedSurvey.farmer_name}
                  </p>
                  <p className="text-xs text-emerald-700">
                    Recorded at {submittedSurvey.latitude.toFixed(5)},{' '}
                    {submittedSurvey.longitude.toFixed(5)} &middot;{' '}
                    {formatDateTime(submittedSurvey.surveyed_at)}
                  </p>
                </div>
              </div>
              <Link
                to="/officer/my-surveys"
                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                View My Surveys
              </Link>
            </div>
          </div>
        )}

        {/* GPS Capture Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div
                className={`rounded-xl p-2.5 ${
                  coords
                    ? 'bg-emerald-100 text-emerald-700'
                    : gpsStatus === 'denied'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-amber-100 text-amber-700'
                }`}
              >
                <Navigation className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {coords ? 'GPS Location Locked' : 'Location Permission Required'}
                </h2>
                {coords ? (
                  <p className="mt-0.5 font-mono text-xs text-slate-600">
                    Lat: {coords.latitude.toFixed(6)} &middot; Lng: {coords.longitude.toFixed(6)} (
                    &plusmn;{coords.accuracy}m) &middot; {formatDateTime(coords.timestamp)}
                  </p>
                ) : (
                  <p className="mt-0.5 text-xs text-slate-500">
                    Allow browser location access so GPS coordinates and address are automatically captured.
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => requestLocation().catch(() => {})}
              disabled={gpsStatus === 'requesting' || geocoding}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
            >
              {gpsStatus === 'requesting' || geocoding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              {gpsStatus === 'requesting'
                ? 'Acquiring GPS...'
                : geocoding
                  ? 'Detecting Address...'
                  : 'Refresh GPS & Address'}
            </button>
          </div>

          {gpsError && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{gpsError}</span>
            </div>
          )}

          {geocodeError && (
            <div className="mt-3 flex flex-col justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 sm:flex-row sm:items-center">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>{geocodeError}</span>
              </div>
              {coords && (
                <button
                  type="button"
                  onClick={() => detectAddressFromCoords(coords.latitude, coords.longitude)}
                  disabled={geocoding}
                  className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  Retry Address Detection
                </button>
              )}
            </div>
          )}

          {coords && (
            <div className="mt-4">
              <MiniLocationMap latitude={coords.latitude} longitude={coords.longitude} />
            </div>
          )}
        </div>

        {/* Farmer / Customer Survey Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <h3 className="text-base font-semibold text-slate-900">Farmer / Customer Information</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Fields marked with * are mandatory. Address fields are auto-filled from GPS and cannot
            be edited manually.
          </p>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Farmer / Customer Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.farmer_name}
                onChange={handleChange('farmer_name')}
                placeholder="e.g., Suresh Deshmukh"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Mobile Number *
              </label>
              <input
                type="tel"
                required
                value={form.mobile_number}
                onChange={handleChange('mobile_number')}
                placeholder="e.g., 9876543210"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            {/* Locked Auto-Detected Address Section */}
            <div className="sm:col-span-2 mt-1 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Lock className="h-3.5 w-3.5 text-emerald-600" />
                  Auto-Detected Location Address (Read-Only)
                </span>
                {geocoding && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Fetching address from GPS...
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Detected Full Address *
                  </label>
                  <input
                    type="text"
                    required
                    readOnly
                    tabIndex={-1}
                    value={detectedAddress.address}
                    placeholder="Waiting for GPS address detection..."
                    className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-700 outline-none select-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Village / Town / Locality *
                  </label>
                  <input
                    type="text"
                    required
                    readOnly
                    tabIndex={-1}
                    value={detectedAddress.village}
                    placeholder="Auto-detected"
                    className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-700 outline-none select-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                    District *
                  </label>
                  <input
                    type="text"
                    required
                    readOnly
                    tabIndex={-1}
                    value={detectedAddress.district}
                    placeholder="Auto-detected"
                    className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-700 outline-none select-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    readOnly
                    tabIndex={-1}
                    value={detectedAddress.state}
                    placeholder="Auto-detected"
                    className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-700 outline-none select-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Primary Crop / Category
              </label>
              <input
                type="text"
                value={form.crop_or_category}
                onChange={handleChange('crop_or_category')}
                placeholder="e.g., Sugarcane, Wheat, Dairy"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Land Area (Acres)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.land_area_acres}
                onChange={handleChange('land_area_acres')}
                placeholder="e.g., 3.5"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Field Notes / Observations
              </label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={handleChange('notes')}
                placeholder="Irrigation needs, soil notes, or follow-up details..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-col-reverse items-stretch justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <MapPin className="h-4 w-4 text-emerald-600" />
              {coords && hasValidAddress
                ? `GPS & address locked (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`
                : 'Waiting for GPS & auto-detected address'}
            </div>
            <button
              type="submit"
              disabled={submitting || geocoding || !coords || !hasValidAddress}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {submitting ? 'Submitting Survey...' : 'Submit Survey Record'}
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  )
}
