import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ClipboardCheck,
  Clock,
  Loader2,
  MapPin,
  Users,
} from 'lucide-react'
import { AppShell } from '../../components/layout/AppShell'
import { StatCard } from '../../components/common/StatCard'
import { SurveyCharts } from '../../components/charts/SurveyCharts'
import { adminApi } from '../../services/api'
import { ACTION_META, formatDateTime, formatRelativeTime } from '../../utils/formatters'

export function AdminOverviewPage() {
  const [stats, setStats] = useState(null)
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    try {
      const [statsData, activityData] = await Promise.all([
        adminApi.getStats(),
        adminApi.getActivity({ limit: 15 }),
      ])
      setStats(statsData)
      setActivity(activityData)
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  return (
    <AppShell
      title="Admin Dashboard"
      subtitle="Overview of field surveys, officer approvals, and live field activity"
    >
      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-400">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {stats?.pending_officers > 0 && (
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
                <p className="text-sm font-medium text-amber-900">
                  {stats.pending_officers} field officer{stats.pending_officers > 1 ? 's are' : ' is'}{' '}
                  waiting for account approval.
                </p>
              </div>
              <Link
                to="/admin/officers?status=pending"
                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
              >
                Review Pending Officers
              </Link>
            </div>
          )}

          {/* KPI Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Surveys"
              value={stats?.total_surveys ?? 0}
              subtitle={`${stats?.surveys_today ?? 0} today · ${stats?.surveys_this_week ?? 0} this week`}
              icon={ClipboardCheck}
              accent="emerald"
            />
            <StatCard
              title="Approved Officers"
              value={stats?.approved_officers ?? 0}
              subtitle={`${stats?.active_officers_today ?? 0} active today`}
              icon={Users}
              accent="sky"
            />
            <StatCard
              title="Pending Approvals"
              value={stats?.pending_officers ?? 0}
              subtitle="Awaiting admin review"
              icon={Clock}
              accent="amber"
            />
            <StatCard
              title="Total Registered"
              value={stats?.total_officers ?? 0}
              subtitle={`${stats?.rejected_officers ?? 0} rejected accounts`}
              icon={MapPin}
              accent="indigo"
            />
          </div>

          {/* Charts */}
          <SurveyCharts
            dailyTrend={stats?.daily_trend || []}
            districtBreakdown={stats?.district_breakdown || []}
          />

          {/* Leaderboard + Recent Activity */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Officer Survey Progress</h3>
                  <p className="text-xs text-slate-500">Top performing approved field officers</p>
                </div>
                <Link
                  to="/admin/officers"
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                >
                  All officers &rarr;
                </Link>
              </div>
              {!stats?.officer_leaderboard?.length ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  No approved officers yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                        <th className="pb-2.5 font-medium">Officer</th>
                        <th className="pb-2.5 font-medium">Region</th>
                        <th className="pb-2.5 font-medium text-right">Surveys</th>
                        <th className="pb-2.5 font-medium text-right">Last GPS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stats.officer_leaderboard.map((item) => (
                        <tr key={item.officer_id} className="hover:bg-slate-50">
                          <td className="py-2.5 font-medium text-slate-900">{item.full_name}</td>
                          <td className="py-2.5 text-xs text-slate-500">
                            {item.assigned_region || '—'}
                          </td>
                          <td className="py-2.5 text-right font-semibold text-emerald-700">
                            {item.survey_count}
                          </td>
                          <td className="py-2.5 text-right text-xs text-slate-500">
                            {formatRelativeTime(item.last_location_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Recent Officer Activity</h3>
                  <p className="text-xs text-slate-500">Real-time signups, GPS pings, and submissions</p>
                </div>
                <Activity className="h-4 w-4 text-slate-400" />
              </div>

              {activity.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">No activity recorded yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {activity.map((item) => {
                    const meta = ACTION_META[item.action_type] || {
                      label: item.action_type,
                      tone: 'bg-slate-100 text-slate-700 border-slate-200',
                    }
                    return (
                      <li key={item.id} className="flex items-start justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.tone}`}
                            >
                              {meta.label}
                            </span>
                            <span className="truncate text-xs font-semibold text-slate-800">
                              {item.officer_name}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-xs text-slate-600">{item.description}</p>
                        </div>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {formatDateTime(item.created_at)}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  )
}
