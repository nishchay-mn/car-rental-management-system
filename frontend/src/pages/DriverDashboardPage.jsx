import { useCallback, useEffect, useState } from 'react';
import {
  CarFront,
  CheckCircle2,
  Clock,
  DollarSign,
  MapPin,
  Navigation,
  Phone,
  Play,
  RotateCcw,
  User,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { extractErrorMessage, formatCurrency, formatDateTime, resolveImageUrl } from '../utils/formatters';

export default function DriverDashboardPage({ section = 'overview' }) {
  const { user, updateLocalUser } = useAuth();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState('');

  // Driver profile editing
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    drivingLicense: user?.drivingLicense || '',
    address: user?.address || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/driver/dashboard');
      setData(res.data);
      if (res.data.driver) {
        updateLocalUser(res.data.driver);
      }
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load driver dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [toast, updateLocalUser]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleAvailabilityChange = async (driverStatus) => {
    try {
      const res = await api.patch('/driver/availability', { driverStatus });
      updateLocalUser(res.data.driver);
      toast.success(res.data.message);
      await loadDashboard();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleTripAction = async (bookingId, status) => {
    setUpdatingId(bookingId);
    try {
      const res = await api.patch(`/driver/trips/${bookingId}/status`, { status });
      toast.success(res.data.message);
      await loadDashboard();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUpdatingId('');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data: resData } = await api.put('/auth/profile', profileForm);
      updateLocalUser(resData.user);
      toast.success('Driver profile updated.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  if (loading && !data) {
    return <LoadingSpinner fullScreen label="Loading Driver Portal..." />;
  }

  const trips = data?.trips || [];
  const stats = data?.stats || {
    totalAssigned: 0,
    upcomingCount: 0,
    activeCount: 0,
    completedCount: 0,
    totalEarnings: 0,
  };

  const completedTrips = trips.filter((t) => t.bookingStatus === 'returned');
  const filteredTrips = trips.filter((t) => {
    if (filter === 'upcoming') return ['pending', 'approved'].includes(t.bookingStatus);
    if (filter === 'active') return t.bookingStatus === 'rented';
    if (filter === 'completed') return t.bookingStatus === 'returned';
    return true;
  });

  const currentDuty = user?.driverStatus || 'available';

  if (section === 'profile') {
    return (
      <div className="max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Driver Profile & Credentials</h1>
          <p className="text-sm text-slate-500">
            Keep your commercial license and contact number up to date for passenger pickups.
          </p>
        </div>
        <form onSubmit={handleSaveProfile} className="card-surface space-y-4 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Full Name</label>
              <input
                required
                value={profileForm.fullName}
                onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Phone</label>
              <input
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">CDL / License No.</label>
              <input
                value={profileForm.drivingLicense}
                onChange={(e) => setProfileForm({ ...profileForm, drivingLicense: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Experience</label>
              <input
                disabled
                value={`${user?.driverExperienceYears || 5} years`}
                className="input-field bg-slate-100"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Home Hub / Address</label>
            <input
              value={profileForm.address}
              onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
              className="input-field"
            />
          </div>
          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? 'Saving...' : 'Save Driver Profile'}
          </button>
        </form>
      </div>
    );
  }

  if (section === 'earnings') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Driver Earnings & Payouts</h1>
          <p className="text-sm text-slate-500">Summary of chauffeur allowances from completed trips.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="card-surface p-5">
            <p className="text-xs font-semibold uppercase text-slate-500">Total Completed Payout</p>
            <p className="mt-2 text-3xl font-extrabold text-emerald-600">
              {formatCurrency(stats.totalEarnings)}
            </p>
          </div>
          <div className="card-surface p-5">
            <p className="text-xs font-semibold uppercase text-slate-500">Completed Trips</p>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">{stats.completedCount}</p>
          </div>
          <div className="card-surface p-5">
            <p className="text-xs font-semibold uppercase text-slate-500">Upcoming Pipeline</p>
            <p className="mt-2 text-3xl font-extrabold text-blue-600">
              {stats.upcomingCount + stats.activeCount}
            </p>
          </div>
        </div>

        <div className="card-surface overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Booking Ref</th>
                <th className="px-5 py-3.5">Vehicle</th>
                <th className="px-5 py-3.5">Passenger</th>
                <th className="px-5 py-3.5">Days</th>
                <th className="px-5 py-3.5 text-right">Allowance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {completedTrips.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-5 py-10 text-center text-slate-400">
                    No completed trips recorded yet.
                  </td>
                </tr>
              ) : (
                completedTrips.map((t) => (
                  <tr key={t._id}>
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-700">
                      {t.bookingReference}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-900">{t.car?.name}</td>
                    <td className="px-5 py-3.5 text-slate-600">{t.user?.fullName}</td>
                    <td className="px-5 py-3.5 text-slate-600">{t.rentalDays}d</td>
                    <td className="px-5 py-3.5 text-right font-bold text-emerald-600">
                      {formatCurrency(t.priceBreakdown?.driverFee || t.rentalDays * 35)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Duty Status Toggle */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <Navigation className="h-3.5 w-3.5" />
            {section === 'trips' ? 'Assigned Trips Queue' : 'Driver Dispatch Overview'}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Welcome, {user?.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            License:{' '}
            <span className="font-mono font-semibold text-slate-700">
              {user?.drivingLicense || 'CDL-VERIFIED'}
            </span>{' '}
            • {user?.driverExperienceYears || 5} yrs experience
          </p>
        </div>

        <div className="card-surface flex items-center gap-2 p-2">
          <span className="px-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Duty:
          </span>
          {[
            { id: 'available', label: 'Available' },
            { id: 'on_trip', label: 'On Trip' },
            { id: 'offline', label: 'Offline' },
          ].map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => handleAvailabilityChange(st.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                currentDuty === st.id
                  ? st.id === 'available'
                    ? 'bg-emerald-600 text-white'
                    : st.id === 'on_trip'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      {section === 'overview' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Assigned Upcoming', value: stats.upcomingCount, icon: Clock, cls: 'bg-blue-50 text-blue-600' },
            { label: 'Active On Road', value: stats.activeCount, icon: CarFront, cls: 'bg-indigo-50 text-indigo-600' },
            { label: 'Completed Trips', value: stats.completedCount, icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-600' },
            { label: 'Driver Earnings', value: formatCurrency(stats.totalEarnings), icon: DollarSign, cls: 'bg-amber-50 text-amber-600' },
          ].map(({ label, value, icon: Icon, cls }) => (
            <div key={label} className="card-surface flex items-center gap-4 p-5">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${cls}`}>
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
                <p className="text-2xl font-extrabold text-slate-900">{value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: `All Assigned (${trips.length})` },
          { id: 'upcoming', label: `Upcoming (${stats.upcomingCount})` },
          { id: 'active', label: `Active (${stats.activeCount})` },
          { id: 'completed', label: `Completed (${stats.completedCount})` },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              filter === f.id
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Assigned Trips List */}
      <div className="space-y-4">
        {filteredTrips.length === 0 ? (
          <EmptyState
            title="No trips in this queue"
            description="When an administrator assigns a chauffeur trip to you, it will appear here with pickup coordinates and customer contact details."
          />
        ) : (
          filteredTrips.map((trip) => (
            <div
              key={trip._id}
              className="card-surface flex flex-col justify-between gap-5 p-6 lg:flex-row lg:items-center"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <img
                  src={resolveImageUrl(trip.car?.images?.[0])}
                  alt={trip.car?.name || 'Vehicle'}
                  className="h-24 w-36 shrink-0 rounded-xl bg-slate-100 object-cover"
                />
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-blue-600">
                      {trip.bookingReference}
                    </span>
                    <StatusBadge status={trip.bookingStatus} />
                    {trip.withDriver && (
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                        Chauffeur Trip
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {trip.car?.name} •{' '}
                    <span className="font-mono text-sm text-slate-500">{trip.car?.registrationNumber}</span>
                  </h3>
                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                      {trip.pickupLocation} → {trip.returnLocation || trip.pickupLocation}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {formatDateTime(trip.pickupDateTime)} to {formatDateTime(trip.returnDateTime)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-slate-700">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <User className="h-3.5 w-3.5 text-slate-400" />
                      Passenger: {trip.user?.fullName || trip.customerSnapshot?.fullName}
                    </span>
                    {(trip.user?.phone || trip.customerSnapshot?.phone) && (
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        {trip.user?.phone || trip.customerSnapshot?.phone}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                <div className="text-left lg:text-right">
                  <p className="text-xs text-slate-500">Driver Allowance ({trip.rentalDays}d)</p>
                  <p className="text-xl font-extrabold text-slate-900">
                    {formatCurrency(trip.priceBreakdown?.driverFee || trip.rentalDays * 35)}
                  </p>
                </div>

                <div className="flex gap-2">
                  {trip.bookingStatus === 'approved' && (
                    <button
                      type="button"
                      disabled={updatingId === trip._id}
                      onClick={() => handleTripAction(trip._id, 'rented')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Start Trip (Handover)
                    </button>
                  )}
                  {trip.bookingStatus === 'rented' && (
                    <button
                      type="button"
                      disabled={updatingId === trip._id}
                      onClick={() => handleTripAction(trip._id, 'returned')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Complete Return
                    </button>
                  )}
                  {trip.bookingStatus === 'pending' && (
                    <span className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
                      Awaiting Admin Approval
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
