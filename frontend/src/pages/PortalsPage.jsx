import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  User,
  Navigation,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  CarFront,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../utils/formatters';

const DASHBOARDS = [
  {
    id: 'customer',
    title: 'User (Customer) Dashboard',
    route: '/dashboard',
    badge: 'Role: Customer',
    accent: 'bg-blue-600',
    badgeCls: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: User,
    demoEmail: 'alex.morgan@example.com',
    demoPass: 'Customer@123',
    description:
      'For customers renting vehicles—browse reservations, view assigned driver details, cancel trips, retry payments, and manage driver profile.',
    highlights: [
      'Upcoming, Active & Past booking tabs',
      '1-click cancellation & mock refund',
      'Assigned chauffeur contact visibility',
    ],
  },
  {
    id: 'driver',
    title: 'Driver Dispatch Dashboard',
    route: '/driver',
    badge: 'Role: Driver',
    accent: 'bg-emerald-600',
    badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: Navigation,
    demoEmail: 'driver@apexdrive.com',
    demoPass: 'Driver@123',
    description:
      'Dedicated console for chauffeurs—toggle online/on-trip/offline duty status, start pickups, complete vehicle returns, and track trip payouts.',
    highlights: [
      'Live Duty Status (Available / On Trip / Offline)',
      'Assigned trips queue & passenger contact',
      'Trip handover, return completion & earnings',
    ],
  },
  {
    id: 'admin',
    title: 'Admin Control Center',
    route: '/admin',
    badge: 'Role: Admin',
    accent: 'bg-slate-900',
    badgeCls: 'bg-purple-50 text-purple-700 border-purple-200',
    icon: ShieldCheck,
    demoEmail: 'admin@apexdrive.com',
    demoPass: 'Admin@12345',
    description:
      'Full fleet & operations control—revenue analytics charts, approve/reject bookings, assign drivers, manage vehicles, users, and platform pricing.',
    highlights: [
      'Revenue & fleet analytics charts',
      'Approve bookings & assign drivers',
      'Car CRUD, image upload & pricing rules',
    ],
  },
];

export default function PortalsPage() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [launchingId, setLaunchingId] = useState('');

  const handleLaunch = async (portal) => {
    if (user?.role === portal.id) {
      navigate(portal.route);
      return;
    }

    setLaunchingId(portal.id);
    try {
      await login(portal.demoEmail, portal.demoPass);
      toast.success(`Signed into ${portal.title}`);
      navigate(portal.route);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not launch dashboard.'));
    } finally {
      setLaunchingId('');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-blue-700">
          <Sparkles className="h-3.5 w-3.5" />
          Unified Access Hub
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          Three Dedicated Dashboards, One Link
        </h1>
        <p className="mt-2.5 text-sm text-slate-600">
          Launch any of the three role-specific dashboards in one click using pre-seeded demo accounts, or browse the public storefront.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {DASHBOARDS.map((d) => {
          const Icon = d.icon;
          const isCurrent = user?.role === d.id;
          return (
            <div
              key={d.id}
              className="card-surface flex flex-col justify-between p-7 transition-all duration-200 hover:-translate-y-1 hover:shadow-elevated"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-2xl text-white ${d.accent}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-xs font-bold ${d.badgeCls}`}>
                    {d.badge}
                  </span>
                </div>

                <h2 className="mt-5 text-xl font-extrabold text-slate-900">{d.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{d.description}</p>

                <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-700">
                  {d.highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 space-y-2.5 pt-2">
                <div className="rounded-xl bg-slate-50 px-3.5 py-2 text-[11px] text-slate-500">
                  Demo: <span className="font-mono font-semibold text-slate-700">{d.demoEmail}</span>
                </div>
                <button
                  type="button"
                  disabled={launchingId === d.id}
                  onClick={() => handleLaunch(d)}
                  className="btn-primary w-full py-2.5"
                >
                  {launchingId === d.id
                    ? 'Launching...'
                    : isCurrent
                      ? 'Open Current Dashboard'
                      : `Launch ${d.title.split(' ')[0]} Dashboard`}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
            <CarFront className="h-5 w-5 text-blue-400" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">Want to browse as a guest first?</p>
            <p className="text-xs text-slate-500">
              Explore the 10-car fleet, filter by dates, or sign in manually via the role selector.
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <Link to="/cars" className="btn-secondary text-xs">
            Browse Fleet
          </Link>
          <Link to="/login" className="btn-dark text-xs">
            Custom Login
          </Link>
        </div>
      </div>
    </div>
  );
}
