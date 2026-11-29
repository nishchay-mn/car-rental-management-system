import { useState } from 'react';
import { Mail, MapPin, Phone, Send, CheckCircle2, HelpCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../utils/formatters';

export default function ContactPage() {
  const toast = useToast();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/contact', form);
      toast.success('Inquiry submitted! Our team will respond shortly.');
      setSubmitted(true);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to submit inquiry.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-600">Support & Inquiries</p>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">Get in Touch</h1>
        <p className="mt-2 text-sm text-slate-600">
          Need assistance with a booking, corporate fleet plan, or airport pickup? Send us a message directly.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Contact Info & Hubs */}
        <div className="space-y-6">
          <div className="card-surface space-y-5 p-6">
            <h2 className="text-lg font-bold text-slate-900">Contact Details</h2>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-blue-600" />
              <div className="text-sm">
                <p className="font-semibold text-slate-900">Headquarters</p>
                <p className="text-slate-600">450 Horizon Boulevard, Suite 300, Austin, TX 78701</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 text-blue-600" />
              <div className="text-sm">
                <p className="font-semibold text-slate-900">24/7 Dispatch Line</p>
                <p className="text-slate-600">+1 (800) 555-0194</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 text-blue-600" />
              <div className="text-sm">
                <p className="font-semibold text-slate-900">Email Support</p>
                <p className="text-slate-600">support@apexdrive.com</p>
              </div>
            </div>
          </div>

          <div className="card-surface overflow-hidden">
            <div className="bg-slate-900 p-5 text-white">
              <h3 className="text-sm font-bold uppercase tracking-wider text-blue-400">
                Pickup Hubs Map
              </h3>
              <p className="mt-1 text-xs text-slate-300">
                Austin Downtown • Airport T1 • Tech Park • Westside Marina • Central Station
              </p>
            </div>
            <iframe
              title="ApexDrive Hub Location"
              src="https://www.openstreetmap.org/export/embed.html?bbox=-97.7631%2C30.2552%2C-97.7231%2C30.2792&layer=mapnik"
              className="h-52 w-full border-0"
              loading="lazy"
            />
          </div>

          <div className="card-surface flex items-center justify-between p-5">
            <div className="flex items-center gap-3">
              <HelpCircle className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-bold text-slate-900">Looking for quick answers?</p>
                <p className="text-xs text-slate-500">Check our rental FAQs on the home page.</p>
              </div>
            </div>
            <Link to="/#faqs" className="text-xs font-bold text-blue-600 hover:underline">
              View FAQs
            </Link>
          </div>
        </div>

        {/* Form */}
        <div className="card-surface p-6 sm:p-8 lg:col-span-2">
          {submitted && (
            <div className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <span>Thank you! Your inquiry has been logged and is visible to our support administrators.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Alex Morgan"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+1 555-234-5678"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Subject *
                </label>
                <input
                  type="text"
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Booking question, corporate inquiry..."
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Message *
              </label>
              <textarea
                rows="5"
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Tell us how we can assist you..."
                className="input-field"
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary px-6 py-3">
              <Send className="h-4 w-4" />
              {submitting ? 'Sending Inquiry...' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
