import { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { COMPARISON_ROWS, PRICING_TIERS, PricingTier } from '../data/plans';

interface PricingPageProps {
  navigate: (to: string) => void;
}

export function PricingPage({ navigate }: PricingPageProps) {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('annual');
  const [selectedPlan, setSelectedPlan] = useState<PricingTier | null>(null);
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [emailError, setEmailError] = useState('');

  const handlePlanAction = (tier: PricingTier) => {
    if (tier.id === 'free') {
      navigate('/tools');
      return;
    }
    setSelectedPlan(tier);
    setSubmitted(false);
    setEmailError('');
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError('Enter a valid work or personal email address.');
      return;
    }
    setEmailError('');
    setSubmitted(true);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="flex flex-col justify-between gap-6 border-b border-zinc-200 pb-8 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-medium text-blue-700">Pricing & Licensing</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
            Transparent plans for solo and team workflows
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm sm:text-base text-zinc-600">
            All 8 browser PDF utilities run locally at zero cost. Upgrade only if you need multi-seat licensing or custom branded deployment presets.
          </p>
        </div>

        {/* Billing Cycle Toggle */}
        <div
          role="group"
          aria-label="Billing interval"
          className="inline-flex self-start rounded-lg border border-zinc-200 bg-white p-1"
        >
          <button
            type="button"
            onClick={() => setBilling('monthly')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              billing === 'monthly'
                ? 'bg-zinc-950 text-white'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBilling('annual')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              billing === 'annual'
                ? 'bg-zinc-950 text-white'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Annual (Save 25%)
          </button>
        </div>
      </div>

      {/* Pricing Cards */}
      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {PRICING_TIERS.map((tier) => {
          const price = billing === 'annual' ? tier.annualPrice : tier.monthlyPrice;
          return (
            <div
              key={tier.id}
              className={`flex flex-col justify-between rounded-xl border bg-white p-6 sm:p-7 ${
                tier.highlighted ? 'border-blue-700' : 'border-zinc-200'
              }`}
            >
              <div>
                <p className="text-xs font-medium text-zinc-500">{tier.audience}</p>
                <h2 className="mt-1.5 font-display text-xl font-bold text-zinc-950">
                  {tier.name}
                </h2>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="font-mono text-4xl font-bold text-zinc-950 tabular-nums">
                    ${price}
                  </span>
                  <span className="text-sm text-zinc-500">
                    /month {billing === 'annual' && price > 0 ? '· billed annually' : ''}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-zinc-600">
                  {tier.summary}
                </p>

                <dl className="mt-6 space-y-3 border-t border-zinc-100 pt-5 text-sm">
                  {tier.specs.map((spec) => (
                    <div key={spec.label} className="flex items-center justify-between gap-4">
                      <dt className="text-zinc-500">{spec.label}</dt>
                      <dd className="font-medium text-zinc-950 tabular-nums text-right">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <button
                type="button"
                onClick={() => handlePlanAction(tier)}
                className={`mt-8 flex h-11 w-full items-center justify-center rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  tier.highlighted
                    ? 'bg-blue-700 text-white hover:bg-blue-800'
                    : 'border border-zinc-200 bg-zinc-50 text-zinc-950 hover:bg-zinc-100'
                }`}
              >
                {tier.ctaLabel}
              </button>
            </div>
          );
        })}
      </div>

      {/* Comparison Matrix */}
      <section className="mt-14">
        <h2 className="font-display text-xl font-bold text-zinc-950">
          Capability comparison matrix
        </h2>
        <div className="mt-5 overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50">
                <th className="px-5 py-3.5 font-semibold text-zinc-900">Capability</th>
                <th className="px-5 py-3.5 font-semibold text-zinc-900">Community Free</th>
                <th className="px-5 py-3.5 font-semibold text-blue-700">Pro Studio</th>
                <th className="px-5 py-3.5 font-semibold text-zinc-900">Team Workspace</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature} className="hover:bg-zinc-50/70">
                  <td className="px-5 py-3.5 font-medium text-zinc-900">{row.feature}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-zinc-700 tabular-nums">{row.free}</td>
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold text-zinc-950 tabular-nums">{row.pro}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-zinc-700 tabular-nums">{row.team}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Plan Inquiry Modal */}
      {selectedPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="plan-modal-title"
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-blue-700">{selectedPlan.audience}</p>
                <h3 id="plan-modal-title" className="mt-1 font-display text-lg font-bold text-zinc-950">
                  {selectedPlan.name} — ${billing === 'annual' ? selectedPlan.annualPrice : selectedPlan.monthlyPrice}/mo
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                aria-label="Close modal"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submitted ? (
              <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-700 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-emerald-950">
                      Workspace preview activated
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-emerald-800">
                      Confirmation noted for {email}. All 8 browser PDF tools are unlocked and ready to use right now with zero server setup.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlan(null);
                    navigate('/tools');
                  }}
                  className="mt-4 flex h-10 w-full items-center justify-center rounded-lg bg-zinc-950 text-sm font-semibold text-white hover:bg-zinc-800 cursor-pointer"
                >
                  Open PDF Tools
                </button>
              </div>
            ) : (
              <form onSubmit={handleRequestSubmit} className="mt-5 space-y-4">
                <p className="text-sm text-zinc-600">
                  Enter your email to register your {selectedPlan.name} license configuration. Note: This template runs 100% locally without external payment gateways.
                </p>
                <div>
                  <label htmlFor="license-email" className="block text-xs font-semibold text-zinc-800">
                    Work Email
                  </label>
                  <input
                    id="license-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="mt-1.5 h-10 w-full rounded-lg border border-zinc-200 px-3 text-sm text-zinc-950 focus:border-blue-700 focus:outline-none"
                  />
                  {emailError && (
                    <p className="mt-1.5 text-xs text-red-600">{emailError}</p>
                  )}
                </div>
                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPlan(null)}
                    className="h-10 rounded-lg border border-zinc-200 px-4 text-sm font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-10 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
                  >
                    Confirm Selection
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
