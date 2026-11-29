import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Clock,
  BadgeDollarSign,
  Sparkles,
  ArrowRight,
  Star,
  ChevronDown,
  Zap,
  CarFront,
} from 'lucide-react';
import api from '../services/api';
import CarCard from '../components/CarCard';
import SearchBarWidget from '../components/SearchBarWidget';
import LoadingSpinner from '../components/LoadingSpinner';

const CATEGORIES = [
  { name: 'Sedan', countLabel: 'Executive Comfort', emoji: '🚘' },
  { name: 'SUV', countLabel: 'All-Terrain Space', emoji: '🚙' },
  { name: 'Luxury', countLabel: 'Chauffeur Grade', emoji: '✨' },
  { name: 'Electric', countLabel: 'Zero Emission', emoji: '⚡' },
  { name: 'Sports', countLabel: 'Track Performance', emoji: '🏎️' },
  { name: 'MUV', countLabel: 'Group & Family', emoji: '🚐' },
];

const TESTIMONIALS = [
  {
    name: 'Sophia Chen',
    role: 'Product Director, Austin',
    quote:
      'Picked up the Model S Plaid at Tech Park in under five minutes. Transparent tax and fee breakdown with zero surprise counter charges.',
  },
  {
    name: 'Liam Carter',
    role: 'Management Consultant',
    quote:
      'The real-time availability check saved our team during a peak conference week. Cleanest fleet and smoothest digital checkout I have used.',
  },
  {
    name: 'Ananya Verma',
    role: 'Weekend Traveler',
    quote:
      'Booked a Porsche 911 for our anniversary road trip. Instant dashboard updates and seamless return verification.',
  },
];

const FAQS = [
  {
    q: 'What documents do I need to pick up a vehicle?',
    a: 'You need a valid driver’s license, a matching booking reference from your ApexDrive dashboard, and a government-issued photo ID.',
  },
  {
    q: 'Can I cancel or modify my booking?',
    a: 'Yes! You can cancel directly from your Customer Dashboard at least 12 hours prior to pickup for an automatic full refund.',
  },
  {
    q: 'How are rental charges and taxes calculated?',
    a: 'Every quote displays the daily rate multiplied by rental days, optional collision protection, a flat service fee, and applicable tax—computed transparently before confirmation.',
  },
  {
    q: 'Are double bookings prevented automatically?',
    a: 'Yes. Our backend verifies vehicle availability atomically against active reservations so your confirmed dates are locked exclusively for you.',
  },
];

export default function HomePage() {
  const [featuredCars, setFeaturedCars] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadHome() {
      try {
        const [carsRes, settingsRes] = await Promise.all([
          api.get('/cars?featured=true&limit=6'),
          api.get('/admin/settings'),
        ]);
        if (!active) return;
        setFeaturedCars(carsRes.data.cars || []);
        setSettings(settingsRes.data.settings || null);
      } catch {
        // Handled gracefully with empty fallback
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHome();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1920&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/70 to-slate-950" />

        <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 sm:pb-24 sm:pt-24 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-blue-300">
              <Sparkles className="h-3.5 w-3.5" />
              Next-Generation Fleet Platform
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              {settings?.heroHeadline || 'Drive the Extraordinary. Anywhere, Anytime.'}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              {settings?.heroSubheadline ||
                'Curated fleet of luxury sedans, performance SUVs, and zero-emission EVs with transparent pricing and instant booking.'}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/cars" className="btn-primary px-6 py-3 text-base">
                Explore Full Fleet
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/portals"
                className="inline-flex items-center gap-2 rounded-xl border border-blue-400/40 bg-blue-500/20 px-6 py-3 text-base font-semibold text-white backdrop-blur-sm transition hover:bg-blue-500/30"
              >
                Open 3 Dashboards
              </Link>
              <Link
                to="/about"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3 text-base font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                How It Works
              </Link>
            </div>
          </div>

          {/* Search Widget */}
          <div className="mt-12">
            <SearchBarWidget locations={settings?.pickupLocations} variant="hero" />
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
              Browse by Style
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-slate-900">Popular Categories</h2>
          </div>
          <Link to="/cars" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700">
            View all vehicles <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.name}
              to={`/cars?category=${encodeURIComponent(cat.name)}`}
              className="card-surface group flex flex-col items-center p-5 text-center transition-all duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-elevated"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-2xl transition-colors group-hover:bg-blue-50">
                {cat.emoji}
              </span>
              <h3 className="mt-3 text-sm font-bold text-slate-900 group-hover:text-blue-600">
                {cat.name}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">{cat.countLabel}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Cars */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
                Handpicked Selection
              </p>
              <h2 className="mt-1 text-3xl font-extrabold text-slate-900">Featured Fleet</h2>
            </div>
            <Link to="/cars" className="btn-secondary">
              Explore All Cars
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading featured vehicles..." />
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredCars.map((car) => (
                <CarCard key={car._id} car={car} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
            The ApexDrive Standard
          </p>
          <h2 className="mt-1 text-3xl font-extrabold text-slate-900">Why Drivers Choose Us</h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: BadgeDollarSign,
              title: 'Transparent Pricing',
              desc: 'Upfront daily rates, optional coverage, and exact tax breakdown with zero hidden fees.',
            },
            {
              icon: ShieldCheck,
              title: 'Conflict-Free Booking',
              desc: 'Atomic reservation locking guarantees your vehicle is exclusively reserved for your schedule.',
            },
            {
              icon: Zap,
              title: 'Fast Digital Handover',
              desc: 'Pre-verified profile and instant booking reference get you behind the wheel in minutes.',
            },
            {
              icon: Clock,
              title: 'Flexible Cancellations',
              desc: 'Plans change. Cancel qualifying reservations up to 12 hours before pickup in one click.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card-surface p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-slate-900 py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-blue-400">
              Verified Experiences
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-white">What Our Customers Say</h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="rounded-2xl border border-slate-800 bg-slate-800/50 p-6">
                <div className="flex gap-1 text-amber-400">
                  {[...Array(5)].map((_, idx) => (
                    <Star key={idx} className="h-4 w-4 fill-amber-400" />
                  ))}
                </div>
                <p className="mt-4 text-sm leading-relaxed text-slate-300">“{t.quote}”</p>
                <div className="mt-5 border-t border-slate-700/70 pt-4">
                  <p className="text-sm font-bold text-white">{t.name}</p>
                  <p className="text-xs text-slate-400">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section id="faqs" className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-blue-600">Got Questions?</p>
          <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="mt-8 space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="card-surface overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between px-6 py-4 text-left"
                >
                  <span className="text-sm font-bold text-slate-900 sm:text-base">{item.q}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? 'rotate-180 text-blue-600' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 px-6 py-4 text-sm leading-relaxed text-slate-600">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-2xl bg-blue-600 p-6 text-white sm:flex-row sm:p-8">
          <div className="flex items-center gap-4">
            <div className="hidden h-12 w-12 items-center justify-center rounded-xl bg-white/15 sm:flex">
              <CarFront className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Ready to hit the road?</h3>
              <p className="text-sm text-blue-100">Browse real-time availability across our entire fleet.</p>
            </div>
          </div>
          <Link
            to="/cars"
            className="rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-blue-700 transition hover:bg-blue-50"
          >
            Browse Fleet Now
          </Link>
        </div>
      </section>
    </div>
  );
}
