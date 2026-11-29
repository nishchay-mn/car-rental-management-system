import { useCallback, useEffect, useState } from 'react';
import { Check, X as XIcon, Car, RotateCcw, Eye } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { extractErrorMessage, formatCurrency, formatDateTime } from '../../utils/formatters';

export default function AdminBookingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const params = statusFilter !== 'All' ? { status: statusFilter } : {};
      const [bookingsRes, driversRes] = await Promise.all([
        api.get('/bookings', { params }),
        api.get('/users?role=driver'),
      ]);
      setBookings(bookingsRes.data.bookings || []);
      setDrivers(driversRes.data.users || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleAssignDriver = async (bookingId, driverId) => {
    try {
      await api.patch(`/bookings/${bookingId}/assign-driver`, { driverId: driverId || null });
      toast.success(driverId ? 'Driver assigned to booking.' : 'Driver removed from booking.');
      await loadBookings();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const updateStatus = async (bookingId, status) => {
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status });
      toast.success(`Booking marked as ${status}.`);
      await loadBookings();
      setSelected(null);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Booking Management</h1>
          <p className="text-sm text-slate-500">
            Approve requests, dispatch vehicles as rented, record returns, or handle cancellations.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {['All', 'pending', 'approved', 'rented', 'returned', 'cancelled', 'rejected'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === st
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading bookings..." />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Booking Ref</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Vehicle</th>
                  <th className="px-5 py-3.5">Schedule</th>
                  <th className="px-5 py-3.5">Driver</th>
                  <th className="px-5 py-3.5">Amount & Pay</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Workflow Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-800">
                      {b.bookingReference}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{b.user?.fullName}</p>
                      <p className="text-xs text-slate-500">{b.user?.email}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{b.car?.name}</p>
                      <p className="text-xs text-slate-500">{b.car?.registrationNumber}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      <p>{formatDateTime(b.pickupDateTime)}</p>
                      <p className="text-slate-400">to {formatDateTime(b.returnDateTime)}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      {b.withDriver && (
                        <span className="mb-1 inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                          Requested Driver
                        </span>
                      )}
                      <select
                        value={b.assignedDriver?._id || ''}
                        onChange={(e) => handleAssignDriver(b._id, e.target.value)}
                        disabled={['returned', 'cancelled', 'rejected'].includes(b.bookingStatus)}
                        className="input-field py-1 text-xs disabled:bg-slate-100"
                      >
                        <option value="">Unassigned</option>
                        {drivers.map((d) => (
                          <option key={d._id} value={d._id}>
                            {d.fullName}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900">{formatCurrency(b.totalAmount)}</p>
                      <StatusBadge status={b.paymentStatus} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={b.bookingStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {b.bookingStatus === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => updateStatus(b._id, 'approved')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              <Check className="h-3.5 w-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => updateStatus(b._id, 'rejected')}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                            >
                              <XIcon className="h-3.5 w-3.5" /> Reject
                            </button>
                          </>
                        )}
                        {b.bookingStatus === 'approved' && (
                          <>
                            <button
                              type="button"
                              onClick={() => updateStatus(b._id, 'rented')}
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                            >
                              <Car className="h-3.5 w-3.5" /> Mark Rented
                            </button>
                            <button
                              type="button"
                              onClick={() => updateStatus(b._id, 'cancelled')}
                              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                        {b.bookingStatus === 'rented' && (
                          <button
                            type="button"
                            onClick={() => updateStatus(b._id, 'returned')}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Mark Returned
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelected(b)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                          title="Inspect Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="card-surface max-h-[90vh] w-full max-w-lg overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-extrabold text-slate-900">
                Booking {selected.bookingReference}
              </h3>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <XIcon className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-sm">
              <p><span className="text-slate-500">Customer:</span> <strong>{selected.user?.fullName}</strong> ({selected.user?.email})</p>
              <p><span className="text-slate-500">Phone:</span> {selected.user?.phone || '—'}</p>
              <p><span className="text-slate-500">Vehicle:</span> <strong>{selected.car?.name}</strong></p>
              <p><span className="text-slate-500">Pickup Hub:</span> {selected.pickupLocation}</p>
              <p><span className="text-slate-500">Duration:</span> {selected.rentalDays} days</p>
              <p><span className="text-slate-500">Total:</span> <strong>{formatCurrency(selected.totalAmount)}</strong></p>
              {selected.notes && (
                <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                  <strong>Customer Note:</strong> {selected.notes}
                </p>
              )}
              {selected.statusHistory?.length > 0 && (
                <div className="pt-2">
                  <p className="text-xs font-bold uppercase text-slate-500">Status Timeline</p>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                    {selected.statusHistory.map((h, i) => (
                      <li key={i}>
                        • <strong className="capitalize">{h.status}</strong> — {h.note} ({formatDateTime(h.changedAt)})
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
