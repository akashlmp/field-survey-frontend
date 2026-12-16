import { useCallback, useEffect, useState } from 'react'
import { Loader2, MapPin, RefreshCw, Users } from 'lucide-react'
import { AppShell } from '../../components/layout/AppShell'
import { SurveyMap } from '../../components/maps/SurveyMap'
import { adminApi } from '../../services/api'

export function AdminMapPage() {
  const [surveys, setSurveys] = useState([])
  const [officers, setOfficers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showSurveys, setShowSurveys] = useState(true)
  const [showOfficers, setShowOfficers] = useState(true)
  const [selectedOfficerId, setSelectedOfficerId] = useState('')

  const loadMapData = useCallback(async () => {
    setLoading(true)
    try {
      const [surveyRes, officerRes] = await Promise.all([
        adminApi.getSurveys({
          officer_id: selectedOfficerId || undefined,
          limit: 500,
        }),
        adminApi.getOfficers({ status: 'approved' }),
      ])
      setSurveys(surveyRes.items)
      setOfficers(officerRes)
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [selectedOfficerId])

  useEffect(() => {
    loadMapData()
  }, [loadMapData])

  const officersWithGps = officers.filter(
    (o) => o.last_latitude != null && o.last_longitude != null,
  )

  return (
    <AppShell
      title="Interactive Field Map"
      subtitle="Explore farmer/customer survey pins and officers' last reported GPS positions"
    >
      <div className="space-y-4">
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowSurveys((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                showSurveys
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-500'
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
              Farmer Surveys ({surveys.length})
            </button>

            <button
              type="button"
              onClick={() => setShowOfficers((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                showOfficers
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                  : 'border-slate-200 bg-white text-slate-500'
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
              Officer Locations ({officersWithGps.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-slate-400" />
              <select
                value={selectedOfficerId}
                onChange={(e) => setSelectedOfficerId(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500"
              >
                <option value="">All Field Officers</option>
                {officers.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.full_name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={loadMapData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex h-[520px] items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <Loader2 className="h-7 w-7 animate-spin text-slate-400" />
          </div>
        ) : (
          <SurveyMap
            surveys={surveys}
            officers={
              selectedOfficerId
                ? officers.filter((o) => String(o.id) === String(selectedOfficerId))
                : officers
            }
            showSurveys={showSurveys}
            showOfficers={showOfficers}
            heightClass="h-[540px]"
          />
        )}

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-emerald-600" />
            <strong>F</strong> = Submitted Farmer/Customer Survey
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-indigo-600" />
            <strong>O</strong> = Field Officer Last Reported GPS Location
          </span>
        </div>
      </div>
    </AppShell>
  )
}
