import { Link } from 'react-router-dom';
import { Fuel, Users, Settings2, MapPin, Star, ArrowUpRight } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatCurrency, resolveImageUrl } from '../utils/formatters';

export default function CarCard({ car, searchQuery = '' }) {
  const detailLink = searchQuery ? `/cars/${car._id}?${searchQuery}` : `/cars/${car._id}`;

  return (
    <article className="group card-surface flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated">
      <Link to={detailLink} className="relative block aspect-[16/10] overflow-hidden bg-slate-100">
        <img
          src={resolveImageUrl(car.images?.[0])}
          alt={car.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3.5">
          <span className="rounded-full bg-slate-900/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            {car.category}
          </span>
          <StatusBadge status={car.availabilityStatus} />
        </div>
        {car.isFeatured && (
          <div className="absolute bottom-3 left-3.5 rounded-full bg-blue-600/90 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
            Featured
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              {car.brand} • {car.year}
            </p>
            <Link to={detailLink} className="mt-0.5 block">
              <h3 className="text-lg font-bold text-slate-900 transition-colors group-hover:text-blue-600">
                {car.name}
              </h3>
            </Link>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>{Number(car.rating || 4.8).toFixed(1)}</span>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 text-slate-400" />
          <span className="truncate">{car.location || 'Downtown Hub'}</span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 border-y border-slate-100 py-3 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <Settings2 className="h-3.5 w-3.5 text-slate-400" />
            <span>{car.transmission}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Fuel className="h-3.5 w-3.5 text-slate-400" />
            <span>{car.fuelType}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            <span>{car.seatingCapacity} Seats</span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between pt-1">
          <div>
            <span className="text-xl font-extrabold text-slate-900">
              {formatCurrency(car.pricePerDay)}
            </span>
            <span className="text-xs font-medium text-slate-500"> / day</span>
          </div>
          <Link
            to={detailLink}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-600"
          >
            View & Book
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
