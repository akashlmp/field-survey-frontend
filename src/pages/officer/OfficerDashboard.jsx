import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Loader2,
  MapPin,
  Navigation,
  PlusCircle,
  RefreshCw,
} from 'lucide-react'
import { AppShell } from '../../components/layout/AppShell'
import { StatCard } from '../../components/common/StatCard'
import { EmptyState } from '../../components/common/EmptyState'
import { useGeolocation } from '../../hooks/useGeolocation'
import { officerApi } from '../../services/api'
import { ACTION_META, formatCoords, formatDateTime, formatRelativeTime } from '../../utils/formatters'

export function OfficerDashboard() {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [syncingGps, setSyncingGps] = useState(false)
  const [gpsSyncedMsg, setGpsSyncedMsg] = useState(null)

  const loadActivity = useCallback(async () => {
    try {
      const data = await officerApi.getActivity(20)
      setSummary(data)
    } catch {
      // Handled silently or via empty state
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadActivity()
  }, [loadActivity])

  const handleGpsCaptured = useCallback(
    async (captured) => {
      setSyncingGps(true)
      setGpsSyncedMsg(null)
      try {
        await officerApi.updateLocation({
          latitude: captured.latitude,
          longitude: captured.longitude,
          accuracy_meters: captured.accuracy,
        })
        setGpsSyncedMsg(
          `Live GPS location synced to headquarters at ${formatDateTime(new Date().toISOString())}.`,
        )
        await loadActivity()
      } catch {
        // Error surfaced if needed
      } finally {
        setSyncingGps(false)
      }
    },
    [loadActivity],
  )

  const { status: gpsStatus, coords, error: gpsError, requestLocation } = useGeolocation({
    onLocationCaptured: handleGpsCaptured,
  })

  const activeLat = coords?.latitude ?? summary?.last_latitude
  const activeLng = coords?.longitude ?? summary?.last_longitude

  return (
    <AppShell
      title="Field Officer Dashboard"
      subtitle="Monitor your GPS lock, survey progress, and recent field activity"
    >
      <div className="space-y-6">
        {/* GPS Location Banner */}
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-sky-50 p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-start gap-3.5">
              <div className="rounded-xl bg-emerald-600 p-2.5 text-white shadow-sm">
                <Navigation className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Device GPS &amp; Location Services
                </h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  {activeLat != null && activeLng != null ? (
                    <>
                      Last recorded position:{' '}
                      <span className="font-mono font-semibold text-slate-900">
                        {formatCoords(activeLat, activeLng)}
                      </span>
                      {coords?.accuracy ? ` (±${coords.accuracy}m)` : ''}
                    </>
                  ) : (
                    'Grant location permission to record your GPS coordinates before collecting surveys.'
                  )}
                </p>
                {gpsSyncedMsg && (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {gpsSyncedMsg}
                  </p>
                )}
                {gpsError && <p className="mt-1 text-xs font-medium text-rose-600">{gpsError}</p>}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => requestLocation().catch(() => {})}
                disabled={gpsStatus === 'requesting' || syncingGps}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-700 shadow-sm transition hover:bg-emerald-50 disabled:opacity-60"
              >
                {gpsStatus === 'requesting' || syncingGps ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                {gpsStatus === 'requesting' ? 'Detecting GPS...' : 'Capture & Sync GPS'}
              </button>

              <Link
                to="/officer/new-survey"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <PlusCircle className="h-4 w-4" />
                New Farmer Survey
              </Link>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Surveys Today"
            value={loading ? '—' : summary?.surveys_today ?? 0}
            subtitle="Submitted since midnight IST (Asia/Kolkata)"
            icon={ClipboardCheck}
            accent="emerald"
          />
          <StatCard
            title="Total Surveys"
            value={loading ? '—' : summary?.total_surveys ?? 0}
            subtitle="All farmer records collected"
            icon={Compass}
            accent="sky"
          />
          <StatCard
            title="Last GPS Update"
            value={loading ? '—' : formatRelativeTime(summary?.last_location_at)}
            subtitle={
              summary?.last_location_at
                ? formatDateTime(summary.last_location_at)
                : 'No GPS ping recorded yet'
            }
            icon={MapPin}
            accent="indigo"
          />
        </div>

        {/* Recent Activity Feed */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Your Recent Activity</h3>
              <p className="text-xs text-slate-500">
                Sign-ins, GPS location updates, and submitted surveys
              </p>
            </div>
            <Link
              to="/officer/my-surveys"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              View all surveys &rarr;
            </Link>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-10 text-slate-400">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : !summary?.activities?.length ? (
            <EmptyState
              icon={Activity}
              title="No activity yet"
              description="Capture your GPS location or submit your first farmer survey to get started."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {summary.activities.map((item) => {
                const meta = ACTION_META[item.action_type] || {
                  label: item.action_type,
                  tone: 'bg-slate-100 text-slate-700 border-slate-200',
                }
                return (
                  <li key={item.id} className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.tone}`}
                      >
                        {meta.label}
                      </span>
                      <div>
                        <p className="text-sm text-slate-800">{item.description}</p>
                        {item.latitude != null && item.longitude != null && (
                          <p className="text-xs font-mono text-slate-500">
                            GPS: {formatCoords(item.latitude, item.longitude)}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="shrink-0 text-xs text-slate-400">
                      {formatDateTime(item.created_at)}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </AppShell>
  )
}
