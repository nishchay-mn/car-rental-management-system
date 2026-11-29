import { formatCurrency } from '../utils/formatters';

export function RevenueBarChart({ data = [] }) {
  if (!data.length) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-slate-400">
        No revenue data recorded yet.
      </div>
    );
  }

  const maxRev = Math.max(...data.map((d) => d.revenue), 100);

  return (
    <div className="space-y-4">
      <div className="flex h-56 items-end gap-3 pt-4">
        {data.map((item) => {
          const heightPct = Math.max(8, Math.round((item.revenue / maxRev) * 100));
          return (
            <div key={item.label} className="group flex flex-1 flex-col items-center gap-2">
              <div className="relative flex w-full flex-1 items-end justify-center">
                <div className="pointer-events-none absolute -top-9 z-10 hidden whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white shadow-lg group-hover:block">
                  {formatCurrency(item.revenue)} ({item.bookings} bookings)
                </div>
                <div
                  style={{ height: `${heightPct}%` }}
                  className="w-full max-w-[44px] rounded-t-xl bg-gradient-to-t from-blue-600 to-indigo-400 transition-all duration-300 group-hover:from-blue-700 group-hover:to-indigo-500"
                />
              </div>
              <span className="text-[11px] font-medium text-slate-500">{item.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const STATUS_BAR_COLORS = {
  pending: 'bg-amber-500',
  approved: 'bg-blue-500',
  rented: 'bg-indigo-600',
  returned: 'bg-emerald-500',
  cancelled: 'bg-slate-400',
  rejected: 'bg-rose-500',
};

export function BreakdownProgressList({ items = [], labelKey = 'status', emptyText = 'No data available.' }) {
  if (!items.length) {
    return <p className="py-8 text-center text-sm text-slate-400">{emptyText}</p>;
  }

  const total = items.reduce((sum, item) => sum + item.count, 0) || 1;

  return (
    <div className="space-y-3.5">
      {items.map((item) => {
        const key = item[labelKey];
        const pct = Math.round((item.count / total) * 100);
        const color = STATUS_BAR_COLORS[key] || 'bg-blue-600';

        return (
          <div key={key} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="capitalize text-slate-700">{String(key).replace(/_/g, ' ')}</span>
              <span className="text-slate-500">
                {item.count} ({pct}%)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-500 ${color}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
