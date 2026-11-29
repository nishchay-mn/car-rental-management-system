import { useCallback, useEffect, useState } from 'react';
import { ShieldBan, ShieldCheck, History, X } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { extractErrorMessage, formatCurrency, formatDateOnly } from '../../utils/formatters';

export default function AdminUsersPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [historyModal, setHistoryModal] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users');
      setUsers(data.users || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const toggleUserStatus = async (user) => {
    const nextStatus = user.status === 'active' ? 'blocked' : 'active';
    try {
      await api.patch(`/users/${user._id}/status`, { status: nextStatus });
      toast.success(`User ${nextStatus === 'blocked' ? 'blocked' : 'activated'}.`);
      await loadUsers();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const viewHistory = async (userId) => {
    try {
      const { data } = await api.get(`/users/${userId}/bookings`);
      setHistoryModal(data);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">User Management</h1>
        <p className="text-sm text-slate-500">
          Inspect registered customers, booking history, and manage account access.
        </p>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading registered users..." />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Bookings</th>
                  <th className="px-5 py-3.5">Total Spent</th>
                  <th className="px-5 py-3.5">Joined</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900">{u.fullName}</p>
                      <p className="text-xs text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5 capitalize">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.role === 'admin'
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{u.totalBookings}</td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {formatCurrency(u.totalSpent)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {formatDateOnly(u.createdAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={u.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          onClick={() => viewHistory(u._id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <History className="h-3.5 w-3.5" />
                          History
                        </button>
                        {u.role !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => toggleUserStatus(u)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                              u.status === 'active'
                                ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {u.status === 'active' ? (
                              <>
                                <ShieldBan className="h-3.5 w-3.5" /> Block
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5" /> Activate
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {historyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="card-surface max-h-[85vh] w-full max-w-xl overflow-y-auto p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {historyModal.user.fullName} — Booking History
                </h3>
                <p className="text-xs text-slate-500">{historyModal.user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {historyModal.bookings.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                This customer has no bookings yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {historyModal.bookings.map((b) => (
                  <div
                    key={b._id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm"
                  >
                    <div>
                      <p className="font-mono text-xs font-bold text-blue-600">{b.bookingReference}</p>
                      <p className="font-semibold text-slate-900">{b.car?.name}</p>
                      <p className="text-xs text-slate-500">
                        {formatDateOnly(b.pickupDateTime)} → {formatDateOnly(b.returnDateTime)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900">{formatCurrency(b.totalAmount)}</p>
                      <StatusBadge status={b.bookingStatus} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
