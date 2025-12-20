import Link from 'next/link';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'SoarCaster — Where Can I Fly Today?',
};

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-b from-sky-50 via-white to-white">
      {/* Topographic pattern overlay */}
      <div className="pointer-events-none absolute inset-0 bg-topo opacity-50" />
      
      {/* Ridge silhouette at bottom */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-64 bg-ridge" />
      
      {/* Subtle gradient orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-brand-400/10 blur-3xl" />
        <div className="absolute -right-40 top-1/4 h-[500px] w-[500px] rounded-full bg-brand-300/8 blur-3xl" />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          {/* Logo */}
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-600 shadow-lg shadow-brand-500/25">
            <svg
              className="h-5 w-5 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
              />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-gray-900">SoarCaster</span>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/explore"
            className="hidden sm:inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium text-gray-600 transition-colors hover:text-gray-900 hover:bg-gray-100"
          >
            Explore Map
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white shadow-md shadow-brand-600/20 transition-all hover:bg-brand-700 hover:shadow-lg hover:shadow-brand-600/30"
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 mx-auto max-w-6xl px-6 pt-16 sm:pt-24 lg:pt-32">
        <div className="text-center">
          {/* Status Badge */}
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 backdrop-blur-sm px-4 py-2 shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <span className="text-sm font-medium text-gray-700">
              NSW Pilot Beta — Now Live
            </span>
          </div>

          {/* Headline - Using deeper brand color */}
          <h1 className="mx-auto max-w-4xl text-balance text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
            Best sites{' '}
            <span className="bg-gradient-to-r from-brand-600 to-brand-500 bg-clip-text text-transparent">
              within your limits
            </span>
            {' '}right now
          </h1>

          {/* Subheadline */}
          <p className="mx-auto mt-6 max-w-2xl text-balance text-lg text-gray-600 sm:text-xl">
            Stop checking 6 different apps. Get personalized site recommendations 
            based on your skill level, location, and current conditions.
          </p>

          {/* CTA Buttons */}
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/dashboard"
              className="inline-flex h-13 w-full sm:w-auto items-center justify-center rounded-xl bg-brand-600 px-8 text-base font-semibold text-white shadow-lg shadow-brand-600/25 transition-all hover:bg-brand-700 hover:shadow-xl hover:shadow-brand-600/30 hover:-translate-y-0.5"
            >
              Find My Site
              <svg
                className="ml-2 h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                />
              </svg>
            </Link>
            <Link
              href="#features"
              className="inline-flex h-13 w-full sm:w-auto items-center justify-center rounded-xl border border-gray-300 bg-white px-8 text-base font-medium text-gray-700 shadow-sm transition-all hover:bg-gray-50 hover:border-gray-400"
            >
              See How It Works
            </Link>
          </div>

          {/* Trust indicators */}
          <div className="mt-10 flex items-center justify-center gap-6 text-sm text-gray-500">
            <div className="flex items-center gap-1.5">
              <svg className="h-4 w-4 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              <span>Skill-adjusted</span>
            </div>
            <div className="flex items-center gap-1.5">
              <svg className="h-4 w-4 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              <span>Free for pilots</span>
            </div>
            <div className="flex items-center gap-1.5">
              <svg className="h-4 w-4 text-emerald-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              <span>6 NSW sites</span>
            </div>
          </div>
        </div>

        {/* Hero Visual - App Preview */}
        <div className="mt-16 sm:mt-20">
          <div className="relative mx-auto max-w-4xl">
            {/* Glow effect */}
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-r from-brand-500/20 via-brand-400/10 to-emerald-400/20 blur-2xl" />
            
            {/* App preview card */}
            <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
              {/* Browser chrome */}
              <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50/80 px-4 py-3">
                <div className="flex gap-1.5">
                  <div className="h-3 w-3 rounded-full bg-red-400" />
                  <div className="h-3 w-3 rounded-full bg-amber-400" />
                  <div className="h-3 w-3 rounded-full bg-emerald-400" />
                </div>
                <div className="ml-4 flex-1">
                  <div className="mx-auto w-fit rounded-md bg-white px-4 py-1 text-xs text-gray-500 border border-gray-200">
                    soarcaster.com/dashboard
                  </div>
                </div>
              </div>

              {/* App content preview */}
              <div className="p-6">
                <div className="grid gap-4 lg:grid-cols-3">
                  {/* Top pick card */}
                  <div className="lg:col-span-2 rounded-xl border-2 border-emerald-200 bg-emerald-50/50 p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                        Top Pick
                      </span>
                      <span className="text-xs text-gray-500">Updated 2 min ago</span>
                    </div>
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">Stanwell Park</h3>
                        <p className="mt-1 text-sm text-gray-600">
                          Coastal • 55 min from Sydney
                        </p>
                        <div className="mt-3 flex items-center gap-3 text-sm">
                          <span className="text-gray-700">💨 10 kt SE</span>
                          <span className="text-gray-400">•</span>
                          <span className="text-emerald-600">→ steady</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <div className="flex flex-col items-center rounded-lg bg-emerald-100 border border-emerald-200 px-3 py-2">
                          <span className="text-2xl font-bold text-emerald-700">92</span>
                          <span className="text-[9px] uppercase tracking-wider text-emerald-600">Suit</span>
                        </div>
                        <div className="flex flex-col items-center rounded-lg bg-gray-100 border border-gray-200 px-3 py-2">
                          <span className="text-xl font-semibold text-gray-700">85</span>
                          <span className="text-[9px] uppercase tracking-wider text-gray-500">Conf</span>
                        </div>
                      </div>
                    </div>
                    {/* Mini timeline */}
                    <div className="mt-4 flex gap-0.5">
                      {[40, 60, 75, 85, 92, 90, 88, 82, 70, 55, 40, 30].map((score, i) => (
                        <div
                          key={i}
                          className={`flex-1 h-5 rounded-sm ${
                            score >= 75 ? 'bg-emerald-400' :
                            score >= 50 ? 'bg-lime-400' :
                            score >= 30 ? 'bg-amber-400' : 'bg-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="mt-1 flex justify-between text-[10px] text-gray-400">
                      <span>🌅 5:30</span>
                      <span className="text-emerald-600 font-medium">Best: 10–14</span>
                      <span>🌇 20:00</span>
                    </div>
                  </div>

                  {/* Other sites */}
                  <div className="space-y-3">
                    <div className="rounded-xl border border-gray-200 bg-white p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-semibold text-gray-900">Hill 60</h4>
                          <p className="text-xs text-gray-500">Coastal • 95 min</p>
                        </div>
                        <span className="rounded-lg bg-lime-100 border border-lime-200 px-2 py-1 text-lg font-bold text-lime-700">
                          85
                        </span>
                      </div>
                    </div>
                    <div className="rounded-xl border border-gray-200 bg-white p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-semibold text-gray-900">Manilla</h4>
                          <p className="text-xs text-gray-500">Thermal • 5.5 hr</p>
                        </div>
                        <span className="rounded-lg bg-lime-100 border border-lime-200 px-2 py-1 text-lg font-bold text-lime-700">
                          80
                        </span>
                      </div>
                    </div>
                    <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 opacity-60">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-semibold text-gray-700">Long Reef</h4>
                          <p className="text-xs text-gray-400">Too strong</p>
                        </div>
                        <span className="rounded-lg bg-red-100 border border-red-200 px-2 py-1 text-lg font-bold text-red-700">
                          25
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Features Section */}
        <section id="features" className="py-24 sm:py-32">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Built for pilots, by pilots
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-gray-600">
              Every feature designed to get you in the air safely, faster.
            </p>
          </div>

          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-all hover:shadow-md hover:border-gray-300"
              >
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold text-gray-900">{feature.title}</h3>
                <p className="mt-2 text-sm text-gray-600 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="py-16 border-t border-gray-100">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-bold text-gray-900">How it works</h2>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              { step: '1', title: 'Set your skill level', desc: 'PG2, PG3, or PG4+ — we adjust wind limits for you' },
              { step: '2', title: 'Enter your location', desc: 'See sites ranked by suitability and drive time' },
              { step: '3', title: 'Pick your site', desc: 'Transparent scoring shows exactly why each site works' },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700 font-bold text-lg">
                  {item.step}
                </div>
                <h3 className="font-semibold text-gray-900">{item.title}</h3>
                <p className="mt-2 text-sm text-gray-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-16 text-center">
          <div className="rounded-2xl bg-gradient-to-r from-brand-600 to-brand-500 p-8 sm:p-12 text-white shadow-xl">
            <h2 className="text-2xl font-bold sm:text-3xl">Ready to fly?</h2>
            <p className="mt-3 text-brand-100">
              Find your best site in under 10 seconds.
            </p>
            <Link
              href="/dashboard"
              className="mt-6 inline-flex h-12 items-center justify-center rounded-xl bg-white px-8 text-base font-semibold text-brand-600 shadow-md transition-all hover:bg-brand-50 hover:-translate-y-0.5"
            >
              Open Dashboard
              <svg className="ml-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-gray-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600">
                <svg
                  className="h-4 w-4 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                  />
                </svg>
              </div>
              <span className="font-semibold text-gray-900">SoarCaster</span>
            </div>
            <p className="text-sm text-gray-500">
              Built for NSW pilots 🇦🇺 • Not official flight advice
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

const features = [
  {
    title: 'Skill-Adjusted Scoring',
    description:
      'PG2? PG4? Your skill level adjusts wind thresholds so you only see sites that match your experience.',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
      </svg>
    ),
  },
  {
    title: 'Dual Score System',
    description:
      'Suitability tells you how good. Confidence tells you how sure. Two numbers, total clarity.',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
  {
    title: 'Hourly Timeline',
    description:
      'See at a glance when conditions peak. Plan your session around the best window, not guesswork.',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    title: 'Transparent Scoring',
    description:
      'Click "Why this score?" to see exactly how direction, wind, and gusts affected the recommendation.',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    title: 'Plan B Suggestions',
    description:
      'Every card shows alternatives. If your top pick fills up or conditions shift, you have options.',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
      </svg>
    ),
  },
  {
    title: 'Local Context',
    description:
      'Site-specific warnings like katabatic risk, crowd levels, and access notes from pilots who know.',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
];
