import { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { extractErrorMessage, formatDateTime } from '../../utils/formatters';

export default function AdminInquiriesPage() {
  const toast = useToast();
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadInquiries = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/contact');
      setInquiries(data.inquiries || []);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadInquiries();
  }, [loadInquiries]);

  const handleStatusChange = async (id, inquiryStatus) => {
    try {
      await api.patch(`/contact/${id}`, { inquiryStatus });
      toast.success('Inquiry status updated.');
      await loadInquiries();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this inquiry?')) return;
    try {
      await api.delete(`/contact/${id}`);
      toast.success('Inquiry deleted.');
      await loadInquiries();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Customer Inquiries</h1>
        <p className="text-sm text-slate-500">
          Review contact form submissions and track support resolution.
        </p>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading inquiries..." />
      ) : inquiries.length === 0 ? (
        <div className="card-surface p-12 text-center text-sm text-slate-500">
          No customer inquiries yet.
        </div>
      ) : (
        <div className="space-y-4">
          {inquiries.map((inq) => (
            <div key={inq._id} className="card-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-base font-bold text-slate-900">{inq.subject}</h3>
                    <StatusBadge status={inq.inquiryStatus} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    From <strong>{inq.name}</strong> ({inq.email})
                    {inq.phone ? ` • ${inq.phone}` : ''} • {formatDateTime(inq.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={inq.inquiryStatus}
                    onChange={(e) => handleStatusChange(inq._id, e.target.value)}
                    className="input-field w-auto py-1.5 text-xs font-semibold"
                  >
                    <option value="new">New</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDelete(inq._id)}
                    className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    title="Delete Inquiry"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="mt-3 rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
                {inq.message}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
