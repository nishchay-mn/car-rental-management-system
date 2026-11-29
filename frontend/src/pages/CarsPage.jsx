import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, RotateCcw, Search } from 'lucide-react';
import api from '../services/api';
import CarCard from '../components/CarCard';
import SearchBarWidget from '../components/SearchBarWidget';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { extractErrorMessage } from '../utils/formatters';

const CATEGORIES = ['All', 'Sedan', 'SUV', 'Luxury', 'Sports', 'Electric', 'Hatchback', 'MUV'];
const TRANSMISSIONS = ['All', 'Automatic', 'Manual'];
const FUEL_TYPES = ['All', 'Petrol', 'Diesel', 'Electric', 'Hybrid'];

export default function CarsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [cars, setCars] = useState([]);
  const [brands, setBrands] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || 'All',
    brand: searchParams.get('brand') || 'All',
    transmission: searchParams.get('transmission') || 'All',
    fuelType: searchParams.get('fuelType') || 'All',
    minSeats: searchParams.get('minSeats') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    availabilityStatus: searchParams.get('availabilityStatus') || 'All',
    location: searchParams.get('location') || 'All',
    pickupDateTime: searchParams.get('pickupDateTime') || '',
    returnDateTime: searchParams.get('returnDateTime') || '',
    sort: searchParams.get('sort') || 'featured',
  });

  const fetchCars = useCallback(async (activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      Object.entries(activeFilters).forEach(([k, v]) => {
        if (v !== '' && v !== 'All') params[k] = v;
      });
      const { data } = await api.get('/cars', { params });
      setCars(data.cars || []);
      setTotal(data.total || 0);
      setBrands(data.brands || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load vehicles.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCars(filters);
  }, [filters, fetchCars]);

  const updateFilter = (key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next);

    const params = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (v !== '' && v !== 'All' && k !== 'sort') params.set(k, v);
    });
    if (next.sort !== 'featured') params.set('sort', next.sort);
    setSearchParams(params, { replace: true });
  };

  const resetFilters = () => {
    const cleared = {
      search: '',
      category: 'All',
      brand: 'All',
      transmission: 'All',
      fuelType: 'All',
      minSeats: '',
      maxPrice: '',
      availabilityStatus: 'All',
      location: 'All',
      pickupDateTime: '',
      returnDateTime: '',
      sort: 'featured',
    };
    setFilters(cleared);
    setSearchParams({}, { replace: true });
  };

  const dateQueryString =
    filters.pickupDateTime && filters.returnDateTime
      ? new URLSearchParams({
          pickupDateTime: filters.pickupDateTime,
          returnDateTime: filters.returnDateTime,
          ...(filters.location !== 'All' ? { location: filters.location } : {}),
        }).toString()
      : '';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900">Explore Our Fleet</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Filter by category, powertrain, seating, price, or check live availability for your trip dates.
        </p>
      </div>

      {/* Date & Location Availability Search */}
      <div className="mb-8">
        <SearchBarWidget
          variant="card"
          initialValues={{
            location: filters.location,
            pickupDateTime: filters.pickupDateTime,
            returnDateTime: filters.returnDateTime,
          }}
          onSearch={({ location, pickupDateTime, returnDateTime }) => {
            const next = { ...filters, location, pickupDateTime, returnDateTime };
            setFilters(next);
          }}
        />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
        {/* Filter Sidebar */}
        <aside className="card-surface h-fit space-y-5 p-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <SlidersHorizontal className="h-4 w-4 text-blue-600" />
              <span>Filters</span>
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-600"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Keyword Search
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
                placeholder="Model, brand, city..."
                className="input-field pl-9"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Category
            </label>
            <select
              value={filters.category}
              onChange={(e) => updateFilter('category', e.target.value)}
              className="input-field"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Brand
            </label>
            <select
              value={filters.brand}
              onChange={(e) => updateFilter('brand', e.target.value)}
              className="input-field"
            >
              <option value="All">All Brands</option>
              {brands.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Transmission
              </label>
              <select
                value={filters.transmission}
                onChange={(e) => updateFilter('transmission', e.target.value)}
                className="input-field"
              >
                {TRANSMISSIONS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Fuel
              </label>
              <select
                value={filters.fuelType}
                onChange={(e) => updateFilter('fuelType', e.target.value)}
                className="input-field"
              >
                {FUEL_TYPES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Max Daily Price ({filters.maxPrice ? `$${filters.maxPrice}` : 'Any'})
            </label>
            <input
              type="range"
              min="50"
              max="350"
              step="10"
              value={filters.maxPrice || 350}
              onChange={(e) =>
                updateFilter('maxPrice', Number(e.target.value) === 350 ? '' : e.target.value)
              }
              className="w-full accent-blue-600"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>$50</span>
              <span>$350+</span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Minimum Seats
            </label>
            <select
              value={filters.minSeats}
              onChange={(e) => updateFilter('minSeats', e.target.value)}
              className="input-field"
            >
              <option value="">Any Seating</option>
              <option value="2">2+ Seats</option>
              <option value="4">4+ Seats</option>
              <option value="5">5+ Seats</option>
              <option value="7">7+ Seats</option>
            </select>
          </div>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-3">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-600">
              Showing <span className="font-bold text-slate-900">{total}</span> vehicles
              {filters.pickupDateTime && filters.returnDateTime && (
                <span className="ml-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                  Available for selected dates
                </span>
              )}
            </p>

            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-500">Sort by:</label>
              <select
                value={filters.sort}
                onChange={(e) => updateFilter('sort', e.target.value)}
                className="input-field w-auto py-1.5 text-xs font-semibold"
              >
                <option value="featured">Featured First</option>
                <option value="popular">Most Popular</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="newest">Newest Models</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {loading ? (
            <LoadingSpinner label="Searching fleet availability..." />
          ) : cars.length === 0 ? (
            <EmptyState
              title="No matching vehicles found"
              description="Try adjusting your filters or selecting a wider pickup/return window."
              action={
                <button type="button" onClick={resetFilters} className="btn-primary">
                  Reset All Filters
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {cars.map((car) => (
                <CarCard key={car._id} car={car} searchQuery={dateQueryString} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
