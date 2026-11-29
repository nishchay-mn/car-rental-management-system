import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { extractErrorMessage } from '../../utils/formatters';

export default function AdminSettingsPage() {
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const { data } = await api.get('/admin/settings');
        setForm({
          ...data.settings,
          pickupLocationsText: (data.settings.pickupLocations || []).join(', '),
        });
      } catch (err) {
        toast.error(extractErrorMessage(err));
      }
    }
    load();
  }, [toast]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        taxRate: Number(form.taxRate),
        serviceFee: Number(form.serviceFee),
        insuranceDailyRate: Number(form.insuranceDailyRate),
        driverDailyRate: Number(form.driverDailyRate),
        cancellationHoursBeforePickup: Number(form.cancellationHoursBeforePickup),
        companyName: form.companyName,
        supportEmail: form.supportEmail,
        supportPhone: form.supportPhone,
        officeAddress: form.officeAddress,
        heroHeadline: form.heroHeadline,
        heroSubheadline: form.heroSubheadline,
        pickupLocations: form.pickupLocationsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      await api.put('/admin/settings', payload);
      toast.success('Platform pricing and content settings saved.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <LoadingSpinner label="Loading platform settings..." />;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Pricing & Content Settings</h1>
        <p className="text-sm text-slate-500">
          Configure server-side tax rates, additional fees, cancellation windows, and homepage copy.
        </p>
      </div>

      <form onSubmit={handleSave} className="card-surface space-y-6 p-6">
        <div>
          <h2 className="text-base font-bold text-slate-900">Pricing & Policy Rules</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Tax Rate (decimal, e.g. 0.18 for 18%)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="0.5"
                value={form.taxRate}
                onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Flat Service Fee ($)
              </label>
              <input
                type="number"
                min="0"
                value={form.serviceFee}
                onChange={(e) => setForm({ ...form, serviceFee: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Daily Insurance Waiver ($)
              </label>
              <input
                type="number"
                min="0"
                value={form.insuranceDailyRate}
                onChange={(e) => setForm({ ...form, insuranceDailyRate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Daily Chauffeur / Driver Rate ($)
              </label>
              <input
                type="number"
                min="0"
                value={form.driverDailyRate ?? 35}
                onChange={(e) => setForm({ ...form, driverDailyRate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Free Cancellation Window (hours before pickup)
              </label>
              <input
                type="number"
                min="0"
                value={form.cancellationHoursBeforePickup}
                onChange={(e) => setForm({ ...form, cancellationHoursBeforePickup: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h2 className="text-base font-bold text-slate-900">Website Content & Locations</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Homepage Hero Headline
              </label>
              <input
                value={form.heroHeadline}
                onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Homepage Hero Subheadline
              </label>
              <textarea
                rows="2"
                value={form.heroSubheadline}
                onChange={(e) => setForm({ ...form, heroSubheadline: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Pickup Locations (comma-separated)
              </label>
              <input
                value={form.pickupLocationsText}
                onChange={(e) => setForm({ ...form, pickupLocationsText: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" />
          {saving ? 'Saving Settings...' : 'Save Platform Settings'}
        </button>
      </form>
    </div>
  );
}
