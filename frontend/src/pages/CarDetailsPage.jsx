import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Fuel,
  Gauge,
  MapPin,
  Settings2,
  Shield,
  Star,
  Users,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  extractErrorMessage,
  formatCurrency,
  formatDateTime,
  getDefaultPickupReturn,
  resolveImageUrl,
} from '../utils/formatters';

const DEFAULT_LOCATIONS = [
  'Downtown Hub',
  'International Airport Terminal 1',
  'Tech Park Central',
  'Westside Marina',
  'Central Railway Station',
];

export default function CarDetailsPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const defaults = getDefaultPickupReturn();

  const [car, setCar] = useState(null);
  const [upcomingReservations, setUpcomingReservations] = useState([]);
  const [activeImg, setActiveImg] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [pickupLocation, setPickupLocation] = useState(searchParams.get('location') || '');
  const [pickupDateTime, setPickupDateTime] = useState(
    searchParams.get('pickupDateTime') || defaults.pickupDateTime
  );
  const [returnDateTime, setReturnDateTime] = useState(
    searchParams.get('returnDateTime') || defaults.returnDateTime
  );
  const [includeInsurance, setIncludeInsurance] = useState(true);
  const [withDriver, setWithDriver] = useState(false);

  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadCar() {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/cars/${id}`);
        if (!active) return;
        setCar(data.car);
        setUpcomingReservations(data.upcomingReservations || []);
        setPickupLocation((prev) => prev || data.car.location || DEFAULT_LOCATIONS[0]);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Unable to load vehicle details.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadCar();
    return () => {
      active = false;
    };
  }, [id]);

  // Live quote check from backend
  useEffect(() => {
    if (!car || !pickupDateTime || !returnDateTime) return;
    let active = true;

    async function fetchQuote() {
      setQuoteLoading(true);
      setQuoteError('');
      try {
        const { data } = await api.post('/bookings/quote', {
          carId: car._id,
          pickupDateTime,
          returnDateTime,
          includeInsurance,
          withDriver,
        });
        if (active) setQuote(data);
      } catch (err) {
        if (active) {
          setQuote(null);
          setQuoteError(extractErrorMessage(err, 'Invalid rental period.'));
        }
      } finally {
        if (active) setQuoteLoading(false);
      }
    }

    fetchQuote();
    return () => {
      active = false;
    };
  }, [car, pickupDateTime, returnDateTime, includeInsurance, withDriver]);

  const handleBookNow = () => {
    if (!car || !quote?.available) return;
    const params = new URLSearchParams({
      carId: car._id,
      pickupLocation,
      pickupDateTime,
      returnDateTime,
      includeInsurance: String(includeInsurance),
      withDriver: String(withDriver),
    });
    navigate(`/checkout?${params.toString()}`);
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading vehicle specifications..." />;

  if (error || !car) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-lg font-semibold text-rose-600">{error || 'Vehicle not found'}</p>
        <Link to="/cars" className="btn-primary mt-5">
          Back to Fleet
        </Link>
      </div>
    );
  }

  const images = car.images?.length ? car.images : [''];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/cars"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Fleet
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left: Gallery + Details */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card-surface overflow-hidden">
            <div className="aspect-[16/9] bg-slate-100">
              <img
                src={resolveImageUrl(images[activeImg])}
                alt={car.name}
                className="h-full w-full object-cover"
              />
            </div>
            {images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto border-t border-slate-100 p-4">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImg(idx)}
                    className={`h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                      activeImg === idx ? 'border-blue-600' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={resolveImageUrl(img)} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="card-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-blue-700">
                    {car.category}
                  </span>
                  <StatusBadge status={car.availabilityStatus} />
                </div>
                <h1 className="mt-3 text-3xl font-extrabold text-slate-900">{car.name}</h1>
                <p className="mt-1 text-sm text-slate-500">
                  {car.brand} • {car.model} • {car.year} • Plate {car.registrationNumber}
                </p>
              </div>
              <div className="text-right">
                <p className="text-3xl font-extrabold text-slate-900">
                  {formatCurrency(car.pricePerDay)}
                </p>
                <p className="text-xs font-medium text-slate-500">per day + taxes</p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-5">
              {[
                { icon: Settings2, label: 'Transmission', val: car.transmission },
                { icon: Fuel, label: 'Fuel Type', val: car.fuelType },
                { icon: Users, label: 'Capacity', val: `${car.seatingCapacity} Seats` },
                { icon: Gauge, label: 'Efficiency', val: car.mileage || '16 km/l' },
                { icon: Star, label: 'Rating', val: `${Number(car.rating || 4.8).toFixed(1)} / 5` },
              ].map(({ icon: Icon, label, val }) => (
                <div key={label} className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Icon className="h-3.5 w-3.5 text-blue-600" />
                    <span>{label}</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{val}</p>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <h2 className="text-lg font-bold text-slate-900">Vehicle Overview</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{car.description}</p>
            </div>

            {car.features?.length > 0 && (
              <div className="mt-6">
                <h2 className="text-lg font-bold text-slate-900">Features & Amenities</h2>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {car.features.map((feat) => (
                    <div key={feat} className="flex items-center gap-2 text-sm text-slate-700">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
              <h2 className="text-base font-bold text-slate-900">Rental Terms & Guidelines</h2>
              <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-600">
                <li>• Minimum driver age 21 with valid full driving license presented at pickup.</li>
                <li>• Unlimited city mileage included; standard fuel-to-fuel return policy applies.</li>
                <li>• Free cancellation available up to 12 hours prior to scheduled pickup time.</li>
              </ul>
            </div>

            {upcomingReservations.length > 0 && (
              <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
                <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-amber-800">
                  <Calendar className="h-4 w-4" />
                  Upcoming Reserved Windows
                </h3>
                <ul className="mt-2 space-y-1 text-xs text-amber-900">
                  {upcomingReservations.map((r) => (
                    <li key={r._id}>
                      • {formatDateTime(r.pickupDateTime)} → {formatDateTime(r.returnDateTime)} ({r.bookingStatus})
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Right: Booking Summary Widget */}
        <aside className="lg:col-span-1">
          <div className="card-surface sticky top-24 p-6">
            <h2 className="text-xl font-extrabold text-slate-900">Reserve This Vehicle</h2>
            <p className="mt-1 text-xs text-slate-500">
              Real-time server-verified pricing and conflict check.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <MapPin className="h-3.5 w-3.5 text-blue-600" />
                  Pickup Location
                </label>
                <select
                  value={pickupLocation}
                  onChange={(e) => setPickupLocation(e.target.value)}
                  className="input-field"
                >
                  {DEFAULT_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Pickup Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={pickupDateTime}
                  onChange={(e) => setPickupDateTime(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Return Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={returnDateTime}
                  onChange={(e) => setReturnDateTime(e.target.value)}
                  className="input-field"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={includeInsurance}
                  onChange={(e) => setIncludeInsurance(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded text-blue-600"
                />
                <div className="text-xs">
                  <span className="flex items-center gap-1 font-semibold text-slate-900">
                    <Shield className="h-3.5 w-3.5 text-blue-600" />
                    Comprehensive Damage Waiver
                  </span>
                  <span className="text-slate-500">Zero-deductible theft & collision protection</span>
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={withDriver}
                  onChange={(e) => setWithDriver(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded text-blue-600"
                />
                <div className="text-xs">
                  <span className="flex items-center gap-1 font-semibold text-slate-900">
                    <Users className="h-3.5 w-3.5 text-indigo-600" />
                    Add Dedicated Chauffeur / Driver
                  </span>
                  <span className="text-slate-500">Professional verified driver ($35 / day)</span>
                </div>
              </label>
            </div>

            {/* Quote Breakdown */}
            <div className="mt-5 border-t border-slate-100 pt-4">
              {quoteLoading ? (
                <p className="text-center text-xs text-slate-500">Checking live availability...</p>
              ) : quoteError ? (
                <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{quoteError}</span>
                </div>
              ) : quote ? (
                <div className="space-y-2.5 text-sm">
                  {!quote.available && (
                    <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-800">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{quote.conflictMessage}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-600">
                    <span>
                      {formatCurrency(quote.priceBreakdown.dailyRate)} × {quote.rentalDays}{' '}
                      {quote.rentalDays === 1 ? 'day' : 'days'}
                    </span>
                    <span className="font-medium text-slate-900">
                      {formatCurrency(quote.priceBreakdown.baseAmount)}
                    </span>
                  </div>

                  {quote.priceBreakdown.insuranceFee > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Damage Waiver</span>
                      <span className="font-medium text-slate-900">
                        {formatCurrency(quote.priceBreakdown.insuranceFee)}
                      </span>
                    </div>
                  )}

                  {quote.priceBreakdown.driverFee > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Chauffeur / Driver</span>
                      <span className="font-medium text-slate-900">
                        {formatCurrency(quote.priceBreakdown.driverFee)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-600">
                    <span>Service & Prep Fee</span>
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

                  <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-slate-900">
                    <span>Estimated Total</span>
                    <span>{formatCurrency(quote.totalAmount)}</span>
                  </div>
                </div>
              ) : null}
            </div>

            <button
              type="button"
              disabled={!quote?.available || quoteLoading}
              onClick={handleBookNow}
              className="btn-primary mt-5 w-full py-3 text-base"
            >
              {quote?.available ? 'Proceed to Book Now' : 'Unavailable for Selected Dates'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
