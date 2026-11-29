import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, Mail, Lock, CarFront, User, Navigation, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../utils/formatters';

const LOGIN_ROLES = [
  {
    id: 'customer',
    label: 'User',
    title: 'Customer Portal',
    subtitle: 'Book vehicles, track rentals, and manage reservations.',
    icon: User,
    demoEmail: 'alex.morgan@example.com',
    demoPass: 'Customer@123',
  },
  {
    id: 'driver',
    label: 'Driver',
    title: 'Driver Dispatch Portal',
    subtitle: 'Manage assigned chauffeur trips, duty status, and earnings.',
    icon: Navigation,
    demoEmail: 'driver@apexdrive.com',
    demoPass: 'Driver@123',
  },
  {
    id: 'admin',
    label: 'Admin',
    title: 'Admin Control Center',
    subtitle: 'Manage fleet, approve bookings, assign drivers, and view analytics.',
    icon: ShieldCheck,
    demoEmail: 'admin@apexdrive.com',
    demoPass: 'Admin@12345',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '';

  const [selectedRole, setSelectedRole] = useState('customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const activeRoleMeta = LOGIN_ROLES.find((r) => r.id === selectedRole) || LOGIN_ROLES[0];

  const handleSelectRole = (roleObj) => {
    setSelectedRole(roleObj.id);
    setError('');
  };

  const fillDemoForSelectedRole = () => {
    setEmail(activeRoleMeta.demoEmail);
    setPassword(activeRoleMeta.demoPass);
    setError('');
  };

  const submitCredentials = async (targetEmail, targetPassword) => {
    setError('');
    setLoading(true);
    try {
      const user = await login(targetEmail, targetPassword);
      toast.success(`Welcome back, ${user.fullName.split(' ')[0]}!`);
      if (redirectTo) {
        navigate(redirectTo, { replace: true });
      } else if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (user.role === 'driver') {
        navigate('/driver', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid credentials.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitCredentials(email, password);
  };

  return (
    <div className="flex min-h-[82vh] items-center justify-center px-4 py-12">
      <div className="card-surface w-full max-w-md p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white">
            <CarFront className="h-6 w-6 text-blue-400" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Sign in to ApexDrive</h1>
          <p className="mt-1 text-xs text-slate-500">Choose your account portal to continue</p>
        </div>

        {/* Interactive Role Selector */}
        <div className="mt-6 grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1.5">
          {LOGIN_ROLES.map((roleObj) => {
            const Icon = roleObj.icon;
            const active = selectedRole === roleObj.id;
            return (
              <button
                key={roleObj.id}
                type="button"
                onClick={() => handleSelectRole(roleObj)}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all ${
                  active
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {roleObj.label}
              </button>
            );
          })}
        </div>

        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-center">
          <p className="text-xs font-bold text-slate-800">{activeRoleMeta.title}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">{activeRoleMeta.subtitle}</p>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={activeRoleMeta.demoEmail}
                className="input-field pl-10"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Password
              </label>
              <Link to="/forgot-password" className="text-xs font-semibold text-blue-600 hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field pl-10"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            <LogIn className="h-4 w-4" />
            {loading ? 'Signing in...' : `Sign in as ${activeRoleMeta.label}`}
          </button>
        </form>

        {/* Demo Quick Access for Selected Role */}
        <div className="mt-5 flex items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/60 p-3">
          <div className="text-[11px] text-slate-600">
            <p className="font-bold text-slate-800">Demo {activeRoleMeta.label}:</p>
            <p className="font-mono">{activeRoleMeta.demoEmail}</p>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={fillDemoForSelectedRole}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              Fill
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => submitCredentials(activeRoleMeta.demoEmail, activeRoleMeta.demoPass)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-600"
            >
              <Sparkles className="h-3 w-3" />
              One-Click
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don’t have an account?{' '}
          <Link to="/register" className="font-semibold text-blue-600 hover:underline">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
