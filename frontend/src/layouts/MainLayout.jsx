import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  CarFront,
  Menu,
  X,
  User,
  LogOut,
  LayoutDashboard,
  ShieldCheck,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function MainLayout() {
  const { user, isAuthenticated, isAdmin, isDriver, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-blue-600' : 'text-slate-600 hover:text-slate-900'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <CarFront className="h-5 w-5 text-blue-400" />
            </div>
            <span className="font-display text-xl font-extrabold tracking-tight text-slate-900">
              Apex<span className="text-blue-600">Drive</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/cars" className={navLinkClass}>
              Fleet
            </NavLink>
            <NavLink to="/portals" className={navLinkClass}>
              3 Dashboards
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact
            </NavLink>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated ? (
              <>
                {isAdmin && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Admin Portal
                  </Link>
                )}
                {(isDriver || isAdmin) && (
                  <Link
                    to="/driver"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
                  >
                    Driver Portal
                  </Link>
                )}
                <Link
                  to={isDriver ? '/driver' : '/dashboard'}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <LayoutDashboard className="h-4 w-4 text-blue-600" />
                  <span>{user?.fullName?.split(' ')[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                  title="Log out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                >
                  Sign In
                </Link>
                <Link to="/register" className="btn-primary py-2">
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Home
              </NavLink>
              <NavLink to="/cars" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Browse Fleet
              </NavLink>
              <NavLink to="/portals" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                3 Dashboards Hub
              </NavLink>
              <NavLink to="/about" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                About Us
              </NavLink>
              <NavLink to="/contact" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Contact
              </NavLink>
              <div className="my-1 border-t border-slate-100" />
              {isAuthenticated ? (
                <>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="btn-secondary justify-start"
                    >
                      <ShieldCheck className="h-4 w-4 text-blue-600" />
                      Admin Dashboard
                    </Link>
                  )}
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary justify-start"
                  >
                    <User className="h-4 w-4 text-blue-600" />
                    My Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn-secondary justify-start text-rose-600"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-800 bg-slate-950 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
            <div className="md:col-span-1">
              <Link to="/" className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                  <CarFront className="h-5 w-5" />
                </div>
                <span className="font-display text-xl font-extrabold text-white">
                  Apex<span className="text-blue-400">Drive</span>
                </span>
              </Link>
              <p className="mt-4 text-sm leading-relaxed text-slate-400">
                Curated sedans, electric flagships, and performance SUVs with transparent daily pricing and real-time booking availability.
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Explore</h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link to="/cars" className="hover:text-white">Browse Vehicles</Link></li>
                <li><Link to="/cars?category=Electric" className="hover:text-white">Electric Fleet</Link></li>
                <li><Link to="/cars?category=Luxury" className="hover:text-white">Luxury Collection</Link></li>
                <li><Link to="/about" className="hover:text-white">About ApexDrive</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Support</h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li><Link to="/contact" className="hover:text-white">Contact Us</Link></li>
                <li><Link to="/dashboard" className="hover:text-white">Manage Booking</Link></li>
                <li><Link to="/login" className="hover:text-white">Customer Login</Link></li>
                <li><Link to="/forgot-password" className="hover:text-white">Password Recovery</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Contact Details</h4>
              <ul className="mt-4 space-y-3 text-sm text-slate-400">
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                  <span>450 Horizon Boulevard, Suite 300, Austin, TX 78701</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-blue-400" />
                  <span>+1 (800) 555-0194</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-blue-400" />
                  <span>support@apexdrive.com</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800/80 pt-8 text-xs text-slate-500 sm:flex-row">
            <p>© {new Date().getFullYear()} ApexDrive Car Rental Management System. All rights reserved.</p>
            <p>Full-Stack MERN Architecture • BCA Major Project</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
