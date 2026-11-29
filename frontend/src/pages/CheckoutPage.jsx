import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CreditCard,
  Smartphone,
  Building2,
  ShieldCheck,
  CheckCircle2,
  ArrowLeft,
  AlertCircle,
  Lock,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import { extractErrorMessage, formatCurrency, formatDateTime, resolveImageUrl } from '../utils/formatters';

export default function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const carId = searchParams.get('carId');
  const pickupLocation = searchParams.get('pickupLocation') || 'Downtown Hub';
  const pickupDateTime = searchParams.get('pickupDateTime') || '';
  const returnDateTime = searchParams.get('returnDateTime') || '';
  const initialInsurance = searchParams.get('includeInsurance') !== 'false';
  const initialWithDriver = searchParams.get('withDriver') === 'true';

  const [car, setCar] = useState(null);
  const [quote, setQuote] = useState(null);
  const [includeInsurance, setIncludeInsurance] = useState(initialInsurance);
  const [withDriver, setWithDriver] = useState(initialWithDriver);
  const [returnLocation, setReturnLocation] = useState(pickupLocation);
  const [paymentMethod, setPaymentMethod] = useState('card_mock');
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useEffect(() => {
    if (!carId || !pickupDateTime || !returnDateTime) {
      setError('Missing reservation details. Please select a car and dates first.');
      setLoading(false);
      return;
    }

    let active = true;
    async function loadCheckoutData() {
      setLoading(true);
      setError('');
      try {
        const [carRes, quoteRes] = await Promise.all([
          api.get(`/cars/${carId}`),
          api.post('/bookings/quote', {
            carId,
            pickupDateTime,
            returnDateTime,
            includeInsurance,
            withDriver,
          }),
        ]);
        if (!active) return;
        setCar(carRes.data.car);
        setQuote(quoteRes.data);
        if (!quoteRes.data.available) {
          setError(quoteRes.data.conflictMessage || 'Vehicle is not available for these dates.');
        }
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Unable to prepare checkout summary.'));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCheckoutData();
    return () => {
      active = false;
    };
  }, [carId, pickupDateTime, returnDateTime, includeInsurance, withDriver]);

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!quote?.available) return;
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/bookings', {
        carId,
        pickupLocation,
        returnLocation,
        pickupDateTime,
        returnDateTime,
        includeInsurance,
        withDriver,
        paymentMethod,
        simulatePaymentFailure: simulateFailure,
        notes,
      });
      setConfirmedBooking(data.booking);
      toast.success(`Booking ${data.booking.bookingReference} created!`);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Could not complete booking.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Calculating authoritative quote..." />;

  if (confirmedBooking) {
    const isFailed = confirmedBooking.paymentStatus === 'failed';
    return (
      <div className="mx-auto max-w-2xl px-4 py-14">
        <div className="card-surface p-8 text-center">
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
              isFailed ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'
            }`}
          >
            {isFailed ? <AlertCircle className="h-8 w-8" /> : <CheckCircle2 className="h-8 w-8" />}
          </div>

          <h1 className="mt-5 text-2xl font-extrabold text-slate-900">
            {isFailed ? 'Reservation Held — Payment Attention Needed' : 'Booking Confirmed!'}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Reference Code:{' '}
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono font-bold text-slate-900">
              {confirmedBooking.bookingReference}
            </span>
          </p>

          <div className="mt-6 space-y-2.5 rounded-2xl bg-slate-50 p-5 text-left text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Vehicle</span>
              <span className="font-semibold text-slate-900">{confirmedBooking.car?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Pickup</span>
              <span className="font-medium text-slate-900">
                {formatDateTime(confirmedBooking.pickupDateTime)} ({confirmedBooking.pickupLocation})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Return</span>
              <span className="font-medium text-slate-900">
                {formatDateTime(confirmedBooking.returnDateTime)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Booking Status</span>
              <span className="font-semibold capitalize text-blue-600">
                {confirmedBooking.bookingStatus}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Payment Status (Demo)</span>
              <span className="font-semibold capitalize text-slate-900">
                {confirmedBooking.paymentStatus}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-slate-900">
              <span>Total Amount</span>
              <span>{formatCurrency(confirmedBooking.totalAmount)}</span>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/dashboard" className="btn-primary">
              Go to My Dashboard
            </Link>
            <Link to="/cars" className="btn-secondary">
              Browse More Cars
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Vehicle
      </button>

      <h1 className="text-3xl font-extrabold text-slate-900">Booking Checkout</h1>
      <p className="mt-1 text-sm text-slate-500">
        Review your reservation details and complete the demonstration payment flow.
      </p>

      {error && (
        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {car && quote && (
        <form onSubmit={handleConfirmBooking} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Left: Driver & Payment Details */}
          <div className="space-y-6 lg:col-span-2">
            {/* Customer Info */}
            <div className="card-surface p-6">
              <h2 className="text-lg font-bold text-slate-900">Customer Information</h2>
              <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Primary Driver</p>
                  <p className="mt-0.5 font-semibold text-slate-900">{user?.fullName}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Email Address</p>
                  <p className="mt-0.5 font-semibold text-slate-900">{user?.email}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Phone</p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {user?.phone || 'Not provided (add in profile)'}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Driving License</p>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {user?.drivingLicense || 'Required at pickup desk'}
                  </p>
                </div>
              </div>
            </div>

            {/* Trip Preferences */}
            <div className="card-surface space-y-4 p-6">
              <h2 className="text-lg font-bold text-slate-900">Trip Options</h2>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Return Location
                </label>
                <input
                  type="text"
                  value={returnLocation}
                  onChange={(e) => setReturnLocation(e.target.value)}
                  className="input-field"
                />
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4 hover:bg-slate-50">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Include Comprehensive Damage Waiver
                    </p>
                    <p className="text-xs text-slate-500">
                      Recommended protection against accidental scratches & collision
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={includeInsurance}
                  onChange={(e) => setIncludeInsurance(e.target.checked)}
                  className="h-4 w-4 rounded text-blue-600"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4 hover:bg-slate-50">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-indigo-600" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Hire Dedicated Chauffeur / Driver
                    </p>
                    <p className="text-xs text-slate-500">
                      Sit back while a verified driver handles your trip ($35 / day)
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={withDriver}
                  onChange={(e) => setWithDriver(e.target.checked)}
                  className="h-4 w-4 rounded text-blue-600"
                />
              </label>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Special Notes (Optional)
                </label>
                <textarea
                  rows="2"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Flight number, child seat request, arrival instructions..."
                  className="input-field"
                />
              </div>
            </div>

            {/* Mock Payment Flow */}
            <div className="card-surface p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Payment Method</h2>
                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold uppercase text-blue-700">
                  Mock Demo Gateway
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                This demonstration simulates payment statuses safely without processing real cards. Ready for Stripe/Razorpay integration.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { id: 'card_mock', label: 'Demo Card', sub: 'Instant Paid Status', icon: CreditCard },
                  { id: 'upi_mock', label: 'Demo UPI / Wallet', sub: 'Instant Paid Status', icon: Smartphone },
                  { id: 'pay_at_pickup', label: 'Pay at Pickup', sub: 'Pending Payment', icon: Building2 },
                ].map(({ id, label, sub, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPaymentMethod(id)}
                    className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                      paymentMethod === id
                        ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${paymentMethod === id ? 'text-blue-600' : 'text-slate-500'}`} />
                    <span className="mt-2.5 text-sm font-bold text-slate-900">{label}</span>
                    <span className="text-xs text-slate-500">{sub}</span>
                  </button>
                ))}
              </div>

              {paymentMethod !== 'pay_at_pickup' && (
                <label className="mt-4 flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={simulateFailure}
                    onChange={(e) => setSimulateFailure(e.target.checked)}
                    className="rounded text-rose-600"
                  />
                  <span>Simulate failed payment (for testing payment retry flow)</span>
                </label>
              )}
            </div>
          </div>

          {/* Right: Summary */}
          <aside className="lg:col-span-1">
            <div className="card-surface sticky top-24 p-6">
              <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4">
                <img
                  src={resolveImageUrl(car.images?.[0])}
                  alt={car.name}
                  className="h-16 w-24 rounded-xl object-cover"
                />
                <div>
                  <p className="text-xs font-semibold uppercase text-blue-600">{car.brand}</p>
                  <h3 className="text-base font-bold text-slate-900">{car.name}</h3>
                  <p className="text-xs text-slate-500">
                    {car.category} • {car.transmission}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2 border-b border-slate-100 pb-4 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Pickup</span>
                  <span className="font-semibold text-slate-900">{formatDateTime(pickupDateTime)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Return</span>
                  <span className="font-semibold text-slate-900">{formatDateTime(returnDateTime)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Duration</span>
                  <span className="font-semibold text-slate-900">{quote.rentalDays} Days</span>
                </div>
                <div className="flex justify-between">
                  <span>Pickup Hub</span>
                  <span className="font-semibold text-slate-900">{pickupLocation}</span>
                </div>
              </div>

              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Base Rental ({quote.rentalDays}d)</span>
                  <span className="font-medium text-slate-900">
                    {formatCurrency(quote.priceBreakdown.baseAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Insurance Waiver</span>
                  <span className="font-medium text-slate-900">
                    {formatCurrency(quote.priceBreakdown.insuranceFee)}
                  </span>
                </div>
                {quote.priceBreakdown.driverFee > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Chauffeur / Driver</span>
                    <span className="font-medium text-slate-900">
                      {formatCurrency(quote.priceBreakdown.driverFee)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Service Fee</span>
                  <span className="font-medium text-slate-900">
                    {formatCurrency(quote.priceBreakdown.serviceFee)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Taxes ({Math.round(quote.priceBreakdown.taxRate * 100)}%)</span>
                  <span className="font-medium text-slate-900">
                    {formatCurrency(quote.priceBreakdown.taxAmount)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold text-slate-900">
                  <span>Total Due</span>
                  <span>{formatCurrency(quote.totalAmount)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !quote.available}
                className="btn-primary mt-6 w-full py-3"
              >
                <Lock className="h-4 w-4" />
                {submitting ? 'Confirming Reservation...' : 'Confirm & Complete Booking'}
              </button>
            </div>
          </aside>
        </form>
      )}
    </div>
  );
}
