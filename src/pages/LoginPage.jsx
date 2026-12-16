import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, Clock, Loader2, Lock, Mail, Sprout, XCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { authApi } from '../services/api'

export function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [accountNotice, setAccountNotice] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setAccountNotice(null)
    setSubmitting(true)

    try {
      const data = await authApi.login({ email: email.trim(), password })
      login(data)
      navigate(data.user.role === 'admin' ? '/admin' : '/officer', { replace: true })
    } catch (err) {
      const resp = err?.response
      if (resp?.status === 403 && resp?.data?.account_status) {
        setAccountNotice({
          status: resp.data.account_status,
          message: resp.data.detail,
          reason: resp.data.rejection_reason,
        })
      } else {
        setError(resp?.data?.detail || 'Unable to sign in. Please check your credentials.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-400/30">
            <Sprout className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">FieldPulse</h1>
          <p className="mt-1 text-sm text-slate-300">
            Field Survey &amp; Farmer Location Management
          </p>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-slate-200 sm:p-8">
          <h2 className="text-lg font-semibold text-slate-900">Sign in to your account</h2>
          <p className="mt-1 text-sm text-slate-500">
            Admins and approved field officers can sign in below.
          </p>

          {accountNotice && (
            <div
              className={`mt-4 rounded-xl border p-4 text-sm ${
                accountNotice.status === 'pending'
                  ? 'border-amber-200 bg-amber-50 text-amber-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {accountNotice.status === 'pending' ? (
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                )}
                <div>
                  <p className="font-semibold">
                    {accountNotice.status === 'pending'
                      ? 'Account Pending Admin Approval'
                      : 'Registration Rejected'}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed">{accountNotice.message}</p>
                  {accountNotice.reason && (
                    <p className="mt-1.5 text-xs font-medium">
                      Reason: {accountNotice.reason}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@organization.com"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            New field officer?{' '}
            <Link to="/signup" className="font-semibold text-emerald-600 hover:text-emerald-700">
              Create an officer account
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
