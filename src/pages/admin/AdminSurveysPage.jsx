import { useCallback, useEffect, useState } from 'react'
import { ClipboardList, Download, ExternalLink, Loader2, MapPin, Search } from 'lucide-react'
import { AppShell } from '../../components/layout/AppShell'
import { EmptyState } from '../../components/common/EmptyState'
import { Modal } from '../../components/common/Modal'
import { MiniLocationMap } from '../../components/maps/MiniLocationMap'
import { adminApi } from '../../services/api'
import {
  formatCoords,
  formatDateTime,
  getGoogleMapsUrl,
  getTodayISTDate,
} from '../../utils/formatters'

export function AdminSurveysPage() {
  const [surveys, setSurveys] = useState([])
  const [total, setTotal] = useState(0)
  const [officers, setOfficers] = useState([])
  const [search, setSearch] = useState('')
  const [officerId, setOfficerId] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    adminApi
      .getOfficers()
      .then(setOfficers)
      .catch(() => {})
  }, [])

  const loadSurveys = useCallback(async () => {
    setLoading(true)
    try {
      const data = await adminApi.getSurveys({
        search: search || undefined,
        officer_id: officerId || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        limit: 200,
      })
      setSurveys(data.items)
      setTotal(data.total)
    } catch {
      setSurveys([])
    } finally {
      setLoading(false)
    }
  }, [search, officerId, dateFrom, dateTo])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSurveys()
    }, 250)
    return () => clearTimeout(timer)
  }, [loadSurveys])

  const handleExport = async () => {
    setExporting(true)
    try {
      await adminApi.exportSurveysCsv({
        search: search || undefined,
        officer_id: officerId || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      })
    } finally {
      setExporting(false)
    }
  }

  return (
    <AppShell
      title="Farmer / Customer Survey Records"
      subtitle={`${total} matching survey record${total === 1 ? '' : 's'}`}
    >
      <div className="space-y-5">
        {/* Filters */}
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search farmer, mobile, village, district..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-10 pr-3 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={officerId}
              onChange={(e) => setOfficerId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="">All Officers</option>
              {officers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.full_name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={dateFrom}
              max={getTodayISTDate()}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Date from (IST)"
              title="From date (IST - Asia/Kolkata)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={dateTo}
              max={getTodayISTDate()}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Date to (IST)"
              title="To date (IST - Asia/Kolkata)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div className="md:col-span-1">
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting || surveys.length === 0}
              title="Export CSV"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {exporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span className="md:hidden">Export CSV</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : surveys.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No survey records found"
            description="Adjust your filters or wait for field officers to submit surveys."
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Farmer / Customer</th>
                    <th className="px-5 py-3.5 font-semibold">Location</th>
                    <th className="px-5 py-3.5 font-semibold">Crop / Details</th>
                    <th className="px-5 py-3.5 font-semibold">Field Officer</th>
                    <th className="px-5 py-3.5 font-semibold">GPS</th>
                    <th className="px-5 py-3.5 font-semibold">Date &amp; Time (IST)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {surveys.map((survey) => (
                    <tr
                      key={survey.id}
                      onClick={() => setSelected(survey)}
                      className="cursor-pointer transition hover:bg-emerald-50/40"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{survey.farmer_name}</p>
                        <p className="text-xs text-slate-500">{survey.mobile_number}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-700">
                        <p className="font-medium">
                          {survey.village}, {survey.district}
                        </p>
                        <p className="text-slate-500">{survey.state}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {survey.crop_or_category || '—'}
                        {survey.land_area_acres != null && ` (${survey.land_area_acres} ac)`}
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        <p className="font-medium text-slate-800">{survey.officer_name}</p>
                        <p className="text-slate-400">{survey.officer_phone}</p>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-emerald-700">
                        <div className="flex flex-col items-start gap-1">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {formatCoords(survey.latitude, survey.longitude)}
                          </span>
                          <a
                            href={getGoogleMapsUrl(survey.latitude, survey.longitude)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 font-sans text-[11px] font-semibold text-sky-600 hover:text-sky-700 hover:underline"
                          >
                            Google Maps
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {formatDateTime(survey.surveyed_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
                <p className="text-xs font-medium text-slate-500">Mobile Number</p>
                <p className="font-semibold text-slate-900">{selected.mobile_number}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Collected By</p>
                <p className="font-semibold text-slate-900">{selected.officer_name}</p>
                <p className="text-xs text-slate-500">{selected.officer_email}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-medium text-slate-500">Full Address</p>
                <p className="text-slate-900">
                  {selected.address}, {selected.village}, {selected.district}, {selected.state}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Crop / Category</p>
                <p className="text-slate-900">{selected.crop_or_category || '—'}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Land Area</p>
                <p className="text-slate-900">
                  {selected.land_area_acres != null ? `${selected.land_area_acres} acres` : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">GPS Coordinates</p>
                <p className="font-mono text-xs text-slate-900">
                  {formatCoords(selected.latitude, selected.longitude)}
                </p>
                <a
                  href={getGoogleMapsUrl(selected.latitude, selected.longitude)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 ring-1 ring-sky-200 transition hover:bg-sky-100"
                >
                  Open in Google Maps
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Surveyed At</p>
                <p className="text-slate-900">{formatDateTime(selected.surveyed_at)}</p>
              </div>
              {selected.notes && (
                <div className="sm:col-span-2">
                  <p className="text-xs font-medium text-slate-500">Field Notes</p>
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
