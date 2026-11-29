const STATUS_CONFIG = {
  // Booking statuses
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-blue-50 text-blue-700 border-blue-200',
  rented: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  returned: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',

  // Payment statuses
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
  refunded: 'bg-purple-50 text-purple-700 border-purple-200',

  // Car availability
  available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  maintenance: 'bg-orange-50 text-orange-700 border-orange-200',

  // User / Driver statuses
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  blocked: 'bg-rose-50 text-rose-700 border-rose-200',
  on_trip: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  offline: 'bg-slate-100 text-slate-600 border-slate-200',

  // Inquiry statuses
  new: 'bg-blue-50 text-blue-700 border-blue-200',
  in_progress: 'bg-amber-50 text-amber-700 border-amber-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export default function StatusBadge({ status, label }) {
  const key = String(status || '').toLowerCase();
  const cls = STATUS_CONFIG[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  const text = label || String(status || '').replace(/_/g, ' ');

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${cls}`}
    >
      {text}
    </span>
  );
}
