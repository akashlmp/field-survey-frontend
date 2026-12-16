import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList, Loader2, MapPin, Phone, PlusCircle, Search } from 'lucide-react'
import { AppShell } from '../../components/layout/AppShell'
import { EmptyState } from '../../components/common/EmptyState'
import { Modal } from '../../components/common/Modal'
import { MiniLocationMap } from '../../components/maps/MiniLocationMap'
import { officerApi } from '../../services/api'
import { formatCoords, formatDateTime } from '../../utils/formatters'

export function MySurveysPage() {
  const [surveys, setSurveys] = useState([])
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)

  const fetchSurveys = useCallback(async (query) => {
    setLoading(true)
    try {
      const data = await officerApi.getMySurveys({ search: query || undefined, limit: 100 })
      setSurveys(data.items)
      setTotal(data.total)
    } catch {
      setSurveys([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSurveys(search)
    }, 250)
    return () => clearTimeout(timer)
  }, [search, fetchSurveys])

  return (
    <AppShell
      title="My Submitted Surveys"
      subtitle={`${total} farmer/customer record${total === 1 ? '' : 's'} collected`}
    >
      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search farmer, mobile, village, district..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
          <Link
            to="/officer/new-survey"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            <PlusCircle className="h-4 w-4" />
            Collect New Survey
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : surveys.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No surveys found"
            description={
              search
                ? 'Try clearing your search query to see all submitted surveys.'
                : 'You have not submitted any farmer/customer surveys yet.'
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {surveys.map((survey) => (
              <button
                key={survey.id}
                type="button"
                onClick={() => setSelected(survey)}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-emerald-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      {survey.farmer_name}
                    </h3>
                    <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      #{survey.id}
                    </span>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {survey.mobile_number}
                  </p>
                  <p className="mt-2 text-xs text-slate-600">
                    {survey.village}, {survey.district}, {survey.state}
                  </p>
                  {survey.crop_or_category && (
                    <span className="mt-2.5 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {survey.crop_or_category}
                    </span>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1 font-mono">
                    <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                    {formatCoords(survey.latitude, survey.longitude)}
                  </span>
                  <span>{formatDateTime(survey.surveyed_at)}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Survey #${selected.id} — ${selected.farmer_name}` : ''}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <MiniLocationMap latitude={selected.latitude} longitude={selected.longitude} />
            <div className="grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-slate-500">Mobile</p>
                <p className="font-semibold text-slate-900">{selected.mobile_number}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Submitted At</p>
                <p className="font-semibold text-slate-900">{formatDateTime(selected.surveyed_at)}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-medium text-slate-500">Address</p>
                <p className="text-slate-900">
                  {selected.address}, {selected.village}, {selected.district}, {selected.state}
                </p>
              </div>
              {selected.crop_or_category && (
                <div>
                  <p className="text-xs font-medium text-slate-500">Crop / Category</p>
                  <p className="text-slate-900">{selected.crop_or_category}</p>
                </div>
              )}
              {selected.land_area_acres != null && (
                <div>
                  <p className="text-xs font-medium text-slate-500">Land Area</p>
                  <p className="text-slate-900">{selected.land_area_acres} acres</p>
                </div>
              )}
              <div className="sm:col-span-2">
                <p className="text-xs font-medium text-slate-500">GPS Coordinates</p>
                <p className="font-mono text-xs text-slate-900">
                  {formatCoords(selected.latitude, selected.longitude)}
                  {selected.accuracy_meters != null ? ` (±${Math.round(selected.accuracy_meters)}m)` : ''}
                </p>
              </div>
              {selected.notes && (
                <div className="sm:col-span-2">
                  <p className="text-xs font-medium text-slate-500">Notes</p>
                  <p className="text-slate-800">{selected.notes}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  )
}
