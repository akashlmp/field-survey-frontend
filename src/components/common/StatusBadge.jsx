export function StatusBadge({ status }) {
  const styles = {
    approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    pending: 'bg-amber-50 text-amber-700 ring-amber-200',
    rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  }

  const labels = {
    approved: 'Approved',
    pending: 'Pending Approval',
    rejected: 'Rejected',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${
        styles[status] || 'bg-slate-100 text-slate-700 ring-slate-200'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'approved'
            ? 'bg-emerald-500'
            : status === 'pending'
              ? 'bg-amber-500'
              : 'bg-rose-500'
        }`}
      />
      {labels[status] || status}
    </span>
  )
}
