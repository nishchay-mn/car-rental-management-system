import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  CheckCircle2,
  User,
  KeyRound,
  X,
  Eye,
  Ban,
  CreditCard,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { extractErrorMessage, formatCurrency, formatDateTime, resolveImageUrl } from '../utils/formatters';

export default function CustomerDashboardPage() {
  const { user, updateLocalUser } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState('bookings');
  const [bookingFilter, setBookingFilter] = useState('all');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);

  // Profile form
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    drivingLicense: user?.drivingLicense || '',
    address: user?.address || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/bookings/my');
      setBookings(data.bookings || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load bookings.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      await api.patch(`/bookings/${bookingId}/cancel`, {
        reason: 'Cancelled by customer via dashboard',
      });
      toast.success('Booking cancelled.');
      await loadBookings();
      setSelectedBooking(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to cancel booking.'));
    }
  };

  const handleRetryMockPay = async (bookingId) => {
    try {
      await api.patch(`/bookings/${bookingId}/pay`, { paymentMethod: 'card_mock' });
      toast.success('Mock payment completed successfully.');
      await loadBookings();
      setSelectedBooking(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Payment retry failed.'));
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/auth/profile', profileForm);
      updateLocalUser(data.user);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success('Password changed successfully.');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  const upcomingCount = bookings.filter((b) => ['pending', 'approved'].includes(b.bookingStatus)).length;
  const activeCount = bookings.filter((b) => b.bookingStatus === 'rented').length;
  const pastCount = bookings.filter((b) =>
    ['returned', 'cancelled', 'rejected'].includes(b.bookingStatus)
  ).length;

  const filteredBookings = bookings.filter((b) => {
    if (bookingFilter === 'upcoming') return ['pending', 'approved'].includes(b.bookingStatus);
    if (bookingFilter === 'active') return b.bookingStatus === 'rented';
    if (bookingFilter === 'past') return ['returned', 'cancelled', 'rejected'].includes(b.bookingStatus);
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            Welcome back, {user?.fullName?.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your reservations, view payment receipts, and update your driver profile.
          </p>
        </div>
        <Link to="/cars" className="btn-primary">
          Book Another Vehicle
        </Link>
      </div>

      {/* Overview Stats */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card-surface flex items-center gap-4 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <Calendar className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Upcoming</p>
            <p className="text-2xl font-extrabold text-slate-900">{upcomingCount}</p>
          </div>
        </div>
        <div className="card-surface flex items-center gap-4 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active Rentals</p>
            <p className="text-2xl font-extrabold text-slate-900">{activeCount}</p>
          </div>
        </div>
        <div className="card-surface flex items-center gap-4 p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Completed / Past</p>
            <p className="text-2xl font-extrabold text-slate-900">{pastCount}</p>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'bookings', label: 'My Bookings', icon: Calendar },
          { id: 'profile', label: 'Profile Settings', icon: User },
          { id: 'security', label: 'Change Password', icon: KeyRound },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === id
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'bookings' && (
        <div className="mt-6">
          <div className="mb-5 flex flex-wrap gap-2">
            {[
              { id: 'all', label: `All (${bookings.length})` },
              { id: 'upcoming', label: `Upcoming (${upcomingCount})` },
              { id: 'active', label: `Active Rentals (${activeCount})` },
              { id: 'past', label: `Past (${pastCount})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setBookingFilter(f.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  bookingFilter === f.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {loading ? (
            <LoadingSpinner label="Loading your bookings..." />
          ) : filteredBookings.length === 0 ? (
            <EmptyState
              title="No bookings in this view"
              description="Explore our fleet to reserve your next vehicle."
              action={<Link to="/cars" className="btn-primary">Browse Vehicles</Link>}
            />
          ) : (
            <div className="space-y-4">
              {filteredBookings.map((b) => {
                const canCancel = ['pending', 'approved'].includes(b.bookingStatus);
                return (
                  <div
                    key={b._id}
                    className="card-surface flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={resolveImageUrl(b.car?.images?.[0])}
                        alt={b.car?.name || 'Vehicle'}
                        className="h-20 w-28 shrink-0 rounded-xl object-cover bg-slate-100"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-500">
                            {b.bookingReference}
                          </span>
                          <StatusBadge status={b.bookingStatus} />
                          <StatusBadge status={b.paymentStatus} label={`Pay: ${b.paymentStatus}`} />
                        </div>
                        <h3 className="mt-1 text-lg font-bold text-slate-900">
                          {b.car?.name || 'Vehicle'}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {formatDateTime(b.pickupDateTime)} → {formatDateTime(b.returnDateTime)} ({b.rentalDays}d)
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">Pickup: {b.pickupLocation}</p>
                        {b.assignedDriver && (
                          <p className="mt-0.5 text-xs font-medium text-indigo-700">
                            Assigned Driver: {b.assignedDriver.fullName} ({b.assignedDriver.phone || 'Verified'})
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 md:flex-col md:items-end">
                      <p className="text-xl font-extrabold text-slate-900">
                        {formatCurrency(b.totalAmount)}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {b.paymentStatus === 'failed' && !['cancelled', 'rejected'].includes(b.bookingStatus) && (
                          <button
                            type="button"
                            onClick={() => handleRetryMockPay(b._id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            Retry Pay
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedBooking(b)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </button>
                        {canCancel && (
                          <button
                            type="button"
                            onClick={() => handleCancelBooking(b._id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="card-surface mt-6 max-w-2xl space-y-4 p-6">
          <h2 className="text-lg font-bold text-slate-900">Profile Details</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
                Full Name
              </label>
              <input
                type="text"
                required
                value={profileForm.fullName}
                onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
                Phone Number
              </label>
              <input
                type="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
                Driving License No.
              </label>
              <input
                type="text"
                value={profileForm.drivingLicense}
                onChange={(e) => setProfileForm({ ...profileForm, drivingLicense: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
                Email (Read-only)
              </label>
              <input type="email" disabled value={user?.email || ''} className="input-field bg-slate-100" />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
              Address
            </label>
            <input
              type="text"
              value={profileForm.address}
              onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
              className="input-field"
            />
          </div>
          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>
      )}

      {tab === 'security' && (
        <form onSubmit={handleChangePassword} className="card-surface mt-6 max-w-md space-y-4 p-6">
          <h2 className="text-lg font-bold text-slate-900">Change Password</h2>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
              Current Password
            </label>
            <input
              type="password"
              required
              value={passwordForm.currentPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
              New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={passwordForm.confirmPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <button type="submit" disabled={savingPassword} className="btn-primary">
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      )}

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="card-surface max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="font-mono text-xs font-bold text-blue-600">
                  {selectedBooking.bookingReference}
                </p>
                <h3 className="text-lg font-extrabold text-slate-900">Booking Details</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Vehicle</span>
                <span className="font-semibold text-slate-900">{selectedBooking.car?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <StatusBadge status={selectedBooking.bookingStatus} />
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment</span>
                <StatusBadge status={selectedBooking.paymentStatus} />
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pickup</span>
                <span className="font-medium text-slate-900">
                  {formatDateTime(selectedBooking.pickupDateTime)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Return</span>
                <span className="font-medium text-slate-900">
                  {formatDateTime(selectedBooking.returnDateTime)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pickup Location</span>
                <span className="font-medium text-slate-900">{selectedBooking.pickupLocation}</span>
              </div>

              <div className="rounded-xl bg-slate-50 p-4 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span>Base Rental ({selectedBooking.rentalDays}d)</span>
                  <span>{formatCurrency(selectedBooking.priceBreakdown?.baseAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Insurance</span>
                  <span>{formatCurrency(selectedBooking.priceBreakdown?.insuranceFee)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Service Fee</span>
                  <span>{formatCurrency(selectedBooking.priceBreakdown?.serviceFee)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax</span>
                  <span>{formatCurrency(selectedBooking.priceBreakdown?.taxAmount)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-slate-900">
                  <span>Total</span>
                  <span>{formatCurrency(selectedBooking.totalAmount)}</span>
                </div>
              </div>

              {selectedBooking.transactionRef && (
                <p className="text-xs text-slate-500">
                  Transaction Ref: <span className="font-mono">{selectedBooking.transactionRef}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
