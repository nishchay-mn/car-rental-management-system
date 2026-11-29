import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Calendar, Search } from 'lucide-react';
import { getDefaultPickupReturn } from '../utils/formatters';

const DEFAULT_LOCATIONS = [
  'Downtown Hub',
  'International Airport Terminal 1',
  'Tech Park Central',
  'Westside Marina',
  'Central Railway Station',
];

export default function SearchBarWidget({
  locations = DEFAULT_LOCATIONS,
  initialValues = {},
  onSearch,
  variant = 'hero',
}) {
  const defaults = getDefaultPickupReturn();
  const navigate = useNavigate();

  const [location, setLocation] = useState(initialValues.location || 'All');
  const [pickupDateTime, setPickupDateTime] = useState(
    initialValues.pickupDateTime || defaults.pickupDateTime
  );
  const [returnDateTime, setReturnDateTime] = useState(
    initialValues.returnDateTime || defaults.returnDateTime
  );
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (pickupDateTime && returnDateTime) {
      if (new Date(returnDateTime) <= new Date(pickupDateTime)) {
        setError('Return date & time must be after pickup.');
        return;
      }
    }

    const params = new URLSearchParams();
    if (location && location !== 'All') params.set('location', location);
    if (pickupDateTime) params.set('pickupDateTime', pickupDateTime);
    if (returnDateTime) params.set('returnDateTime', returnDateTime);

    if (onSearch) {
      onSearch({ location, pickupDateTime, returnDateTime });
    } else {
      navigate(`/cars?${params.toString()}`);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-2xl p-4 sm:p-5 ${
        variant === 'hero'
          ? 'border border-white/15 bg-white/95 shadow-elevated backdrop-blur-md'
          : 'card-surface'
      }`}
    >
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-4 md:items-end">
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <MapPin className="h-3.5 w-3.5 text-blue-600" />
            Pickup Location
          </label>
          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="input-field"
          >
            <option value="All">All Locations</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <Calendar className="h-3.5 w-3.5 text-blue-600" />
            Pickup Date & Time
          </label>
          <input
            type="datetime-local"
            value={pickupDateTime}
            onChange={(e) => setPickupDateTime(e.target.value)}
            className="input-field"
            required
          />
        </div>

        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <Calendar className="h-3.5 w-3.5 text-blue-600" />
            Return Date & Time
          </label>
          <input
            type="datetime-local"
            value={returnDateTime}
            onChange={(e) => setReturnDateTime(e.target.value)}
            className="input-field"
            required
          />
        </div>

        <div>
          <button type="submit" className="btn-primary h-[42px] w-full">
            <Search className="h-4 w-4" />
            Search Available Cars
          </button>
        </div>
      </div>

      {error && <p className="mt-2.5 text-xs font-medium text-rose-600">{error}</p>}
    </form>
  );
}
