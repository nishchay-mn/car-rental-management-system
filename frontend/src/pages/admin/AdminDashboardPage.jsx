import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CarFront,
  CalendarCheck2,
  Users,
  DollarSign,
  Clock,
  MessageSquare,
  ArrowRight,
} from 'lucide-react';
import api from '../../services/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { RevenueBarChart, BreakdownProgressList } from '../../components/AnalyticsCharts';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await api.get('/admin/dashboard');
        if (active) setData(res.data);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading analytics..." />;
  if (!data) return <p className="text-sm text-rose-600">Unable to load dashboard analytics.</p>;

  const { stats, charts, recentBookings, topCars } = data;

  const kpis = [
    {
      label: 'Total Revenue',
      value: formatCurrency(stats.totalRevenue),
      sub: 'Paid non-cancelled bookings',
      icon: DollarSign,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Total Bookings',
      value: stats.totalBookings,
      sub: `${stats.pendingBookings} awaiting approval`,
      icon: CalendarCheck2,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Fleet Vehicles',
      value: stats.totalCars,
      sub: `${stats.availableCars} available • ${stats.rentedCars} rented`,
      icon: CarFront,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Registered Customers',
      value: stats.totalCustomers,
      sub: `${stats.openInquiries} open inquiries`,
      icon: Users,
      color: 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Admin Dashboard</h1>
          <p className="text-sm text-slate-500">
            Real-time overview of fleet utilization, booking pipelines, and revenue.
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link to="/admin/bookings" className="btn-secondary text-xs">
            <Clock className="h-4 w-4 text-amber-600" />
            Pending Approvals ({stats.pendingBookings})
          </Link>
          <Link to="/admin/inquiries" className="btn-secondary text-xs">
            <MessageSquare className="h-4 w-4 text-blue-600" />
            Inquiries ({stats.openInquiries})
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, sub, icon: Icon, color }) => (
          <div key={label} className="card-surface p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {label}
                </p>
                <p className="mt-2 text-2xl font-extrabold text-slate-900">{value}</p>
                <p className="mt-1 text-xs text-slate-500">{sub}</p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card-surface p-6 lg:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Monthly Revenue Overview</h2>
              <p className="text-xs text-slate-500">Hover bars to inspect monthly revenue & booking count</p>
            </div>
          </div>
          <RevenueBarChart data={charts.monthlySeries} />
        </div>

        <div className="card-surface space-y-6 p-6">
          <div>
            <h2 className="mb-3 text-base font-bold text-slate-900">Booking Status Breakdown</h2>
            <BreakdownProgressList items={charts.statusBreakdown} labelKey="status" />
          </div>
          <div className="border-t border-slate-100 pt-5">
            <h2 className="mb-3 text-base font-bold text-slate-900">Fleet by Category</h2>
            <BreakdownProgressList items={charts.categoryBreakdown} labelKey="category" />
          </div>
        </div>
      </div>

      {/* Recent Bookings & Top Vehicles */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card-surface overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-bold text-slate-900">Recent Bookings</h2>
            <Link
              to="/admin/bookings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
            >
              Manage all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Ref</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Vehicle</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentBookings.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-700">
                      {b.bookingReference}
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">{b.user?.fullName || b.customerSnapshot?.fullName}</p>
                      <p className="text-xs text-slate-500">{formatDateTime(b.pickupDateTime)}</p>
                    </td>
                    <td className="px-5 py-3 text-slate-700">{b.car?.name}</td>
                    <td className="px-5 py-3 font-semibold text-slate-900">
                      {formatCurrency(b.totalAmount)}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={b.bookingStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card-surface p-6">
          <h2 className="text-base font-bold text-slate-900">Most Popular Vehicles</h2>
          <div className="mt-4 space-y-3.5">
            {topCars.map((car) => (
              <div
                key={car._id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">{car.name}</p>
                  <p className="text-xs text-slate-500">
                    {car.category} • {formatCurrency(car.pricePerDay)}/day
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-extrabold text-blue-600">{car.totalBookings}</p>
                  <p className="text-[11px] text-slate-500">trips</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
