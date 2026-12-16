export const IST_TIMEZONE = 'Asia/Kolkata'

export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date)
  return `${formatted} IST`
}

export function getTodayISTDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

export function formatRelativeTime(value) {
  if (!value) return 'Never'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSec < 60) return 'Just now'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  return `${Math.floor(diffSec / 86400)}d ago`
}

export function formatCoords(lat, lng) {
  if (lat === null || lat === undefined || lng === null || lng === undefined) return 'Not recorded'
  return `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`
}

export function getGoogleMapsUrl(lat, lng) {
  if (lat === null || lat === undefined || lng === null || lng === undefined) return null
  return `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`
}

export const ACTION_META = {
  signup: { label: 'Registered', tone: 'bg-sky-50 text-sky-700 border-sky-200' },
  login: { label: 'Signed In', tone: 'bg-slate-100 text-slate-700 border-slate-200' },
  location_ping: { label: 'GPS Ping', tone: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  survey_submitted: { label: 'Survey Saved', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  approved: { label: 'Approved', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  rejected: { label: 'Rejected', tone: 'bg-rose-50 text-rose-700 border-rose-200' },
}
