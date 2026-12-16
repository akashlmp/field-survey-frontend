import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, Loader2, MapPin, Search, Users, X } from 'lucide-react'
import { AppShell } from '../../components/layout/AppShell'
import { StatusBadge } from '../../components/common/StatusBadge'
import { EmptyState } from '../../components/common/EmptyState'
import { Modal } from '../../components/common/Modal'
import { adminApi } from '../../services/api'
import { formatCoords, formatRelativeTime } from '../../utils/formatters'

const TABS = [
  { key: 'all', label: 'All Officers' },
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
]

export function AdminOfficersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialStatus = searchParams.get('status') || 'all'
  const [statusFilter, setStatusFilter] = useState(initialStatus)
  const [search, setSearch] = useState('')
  const [officers, setOfficers] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)

  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')

  const loadOfficers = useCallback(async () => {
    setLoading(true)
    try {
      const data = await adminApi.getOfficers({
        status: statusFilter === 'all' ? undefined : statusFilter,
        search: search || undefined,
      })
      setOfficers(data)
    } catch {
      setOfficers([])
    } finally {
      setLoading(false)
    }
  }, [statusFilter, search])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadOfficers()
    }, 200)
    return () => clearTimeout(timer)
  }, [loadOfficers])

  const handleTabChange = (key) => {
    setStatusFilter(key)
    if (key === 'all') {
      setSearchParams({})
    } else {
      setSearchParams({ status: key })
    }
  }

  const handleApprove = async (officerId) => {
    setBusyId(officerId)
    try {
      await adminApi.updateOfficerStatus(officerId, { status: 'approved' })
      await loadOfficers()
    } finally {
      setBusyId(null)
    }
  }

  const handleConfirmReject = async (e) => {
    e.preventDefault()
    if (!rejectTarget) return
    setBusyId(rejectTarget.id)
    try {
      await adminApi.updateOfficerStatus(rejectTarget.id, {
        status: 'rejected',
        rejection_reason: rejectReason.trim() || null,
      })
      setRejectTarget(null)
      setRejectReason('')
      await loadOfficers()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <AppShell
      title="Field Officers Management"
      subtitle="Approve or reject new officer registrations and monitor their activity"
    >
      <div className="space-y-5">
        {/* Filter Tabs + Search */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTabChange(tab.key)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  statusFilter === tab.key
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : officers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No field officers found"
            description="No officers match the selected status filter or search term."
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Officer</th>
                    <th className="px-5 py-3.5 font-semibold">Region</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold">Surveys</th>
                    <th className="px-5 py-3.5 font-semibold">Last Location</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {officers.map((officer) => (
                    <tr key={officer.id} className="hover:bg-slate-50/80">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">{officer.full_name}</p>
                        <p className="text-xs text-slate-500">{officer.email}</p>
                        <p className="text-xs text-slate-500">{officer.phone}</p>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600">
                        {officer.assigned_region || '—'}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={officer.status} />
                        {officer.rejection_reason && (
                          <p className="mt-1 max-w-[180px] truncate text-[11px] text-rose-600">
                            {officer.rejection_reason}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">{officer.survey_count}</p>
                        <p className="text-[11px] text-slate-500">{officer.surveys_today} today</p>
                      </td>
                      <td className="px-5 py-4">
                        {officer.last_latitude != null ? (
                          <div>
                            <p className="inline-flex items-center gap-1 font-mono text-xs text-slate-700">
                              <MapPin className="h-3.5 w-3.5 text-indigo-600" />
                              {formatCoords(officer.last_latitude, officer.last_longitude)}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {formatRelativeTime(officer.last_location_at)}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">No GPS yet</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          {officer.status !== 'approved' && (
                            <button
                              type="button"
                              disabled={busyId === officer.id}
                              onClick={() => handleApprove(officer.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve
                            </button>
                          )}
                          {officer.status !== 'rejected' && (
                            <button
                              type="button"
                              disabled={busyId === officer.id}
                              onClick={() => {
                                setRejectTarget(officer)
                                setRejectReason('')
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          )}
                        </div>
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
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={rejectTarget ? `Reject ${rejectTarget.full_name}` : 'Reject Officer'}
      >
        <form onSubmit={handleConfirmReject} className="space-y-4">
          <p className="text-sm text-slate-600">
            Rejected field officers will not be able to sign in or submit surveys. You may provide an
            optional reason below.
          </p>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Rejection Reason (Optional)
            </label>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g., Duplicate registration or unverified contact details"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-rose-500"
            />
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyId === rejectTarget?.id}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              Confirm Rejection
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  )
}
