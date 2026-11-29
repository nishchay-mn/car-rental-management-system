import { Link } from 'react-router-dom';
import { Award, ShieldCheck, Globe2, Sparkles, ArrowRight } from 'lucide-react';

export default function AboutPage() {
  return (
    <div>
      <section className="bg-slate-950 py-20 text-white">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-blue-400">About ApexDrive</p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Reimagining Modern Mobility Through Engineering & Design
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-slate-300">
            Built for travelers, commuters, and executives who value pristine vehicles, crystal-clear pricing, and reliable digital reservations.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="card-surface p-8">
            <h2 className="text-2xl font-extrabold text-slate-900">Our Mission</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              To eliminate rental desk friction by pairing a meticulously maintained multi-category fleet with an intelligent, concurrency-safe booking engine that respects your schedule and budget.
            </p>
          </div>
          <div className="card-surface p-8">
            <h2 className="text-2xl font-extrabold text-slate-900">Our Vision</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              To become the benchmark digital car rental platform—expanding zero-emission electric mobility across urban hubs while giving fleet operators real-time telemetry and seamless customer management.
            </p>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: ShieldCheck, title: '42-Point Safety Check', desc: 'Every car undergoes multi-point diagnostics prior to dispatch.' },
            { icon: Globe2, title: '5 City & Airport Hubs', desc: 'Convenient pickup points at terminals, tech parks, and downtown.' },
            { icon: Sparkles, title: 'Curated Premium Fleet', desc: 'Latest-model EVs, luxury sedans, family MUVs, and sports coupes.' },
            { icon: Award, title: '99.4% On-Time Handover', desc: 'Automated conflict checks ensure your reserved car is waiting.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card-surface p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm text-slate-600">{desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 rounded-2xl bg-slate-900 p-8 text-white sm:flex-row">
          <div>
            <h3 className="text-xl font-bold">Have questions for our fleet specialists?</h3>
            <p className="mt-1 text-sm text-slate-300">We are available 24/7 for corporate and personal inquiries.</p>
          </div>
          <Link to="/contact" className="btn-primary">
            Contact Us <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
