import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  Send,
} from 'lucide-react'
import { AppShell } from '../../components/layout/AppShell'
import { MiniLocationMap } from '../../components/maps/MiniLocationMap'
import { useGeolocation } from '../../hooks/useGeolocation'
import { officerApi } from '../../services/api'

const INITIAL_FORM = {
  farmer_name: '',
  mobile_number: '',
  address: '',
  village: '',
  district: '',
  state: '',
  crop_or_category: '',
  land_area_acres: '',
  notes: '',
}

export function NewSurveyPage() {
  const [form, setForm] = useState(INITIAL_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [submittedSurvey, setSubmittedSurvey] = useState(null)

  const { status: gpsStatus, coords, error: gpsError, requestLocation } = useGeolocation()

  useEffect(() => {
    // Request browser GPS permission automatically on opening the survey form
    requestLocation().catch(() => {})
  }, [requestLocation])

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
  }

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

    setSubmitting(true)
    try {
      const payload = {
        farmer_name: form.farmer_name.trim(),
        mobile_number: form.mobile_number.trim(),
        address: form.address.trim(),
        village: form.village.trim(),
        district: form.district.trim(),
        state: form.state.trim(),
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
      subtitle="Your current GPS coordinates are automatically captured with every submission"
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
                    {submittedSurvey.longitude.toFixed(5)}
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
                    &plusmn;{coords.accuracy}m)
                  </p>
                ) : (
                  <p className="mt-0.5 text-xs text-slate-500">
                    Allow browser location access so farmer coordinates are accurately recorded.
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => requestLocation().catch(() => {})}
              disabled={gpsStatus === 'requesting'}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
            >
              {gpsStatus === 'requesting' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              {gpsStatus === 'requesting' ? 'Acquiring GPS...' : 'Refresh GPS'}
            </button>
          </div>

          {gpsError && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{gpsError}</span>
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
            Fields marked with * are mandatory.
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

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Full Address *
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={form.address}
                onChange={handleChange('address')}
                placeholder="House / Plot No., Street or Landmark"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Village / Town *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.village}
                onChange={handleChange('village')}
                placeholder="e.g., Baramati"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                District *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.district}
                onChange={handleChange('district')}
                placeholder="e.g., Pune"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                State *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.state}
                onChange={handleChange('state')}
                placeholder="e.g., Maharashtra"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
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
              {coords
                ? `GPS attached (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`
                : 'GPS will be captured on submit'}
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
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
