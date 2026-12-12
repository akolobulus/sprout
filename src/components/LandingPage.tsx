import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  FileCheck2,
  Handshake,
  MessageSquareText,
  ReceiptText,
  ShieldCheck,
} from 'lucide-react';

interface LandingPageProps {
  onNavigateAuth: (mode: 'login' | 'signup') => void;
  onEnterDemo: () => void;
  onNavigateTeam: () => void;
}

export function LandingPage({
  onNavigateAuth,
  onEnterDemo,
  onNavigateTeam,
}: LandingPageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [workflowImgFailed, setWorkflowImgFailed] = useState(false);

  return (
    <div
      id="top"
      className="min-h-screen flex flex-col bg-[#FAFAFB] dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100"
    >
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-xs px-4 sm:px-8 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
        >
          Sprout
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <a
            href="#workflow"
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            How it helps
          </a>
          <a
            href="#services"
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            6 Bankability Pillars
          </a>
          <a
            href="#pricing"
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Pricing &amp; Experts
          </a>
          <a
            href="#faq"
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            FAQ
          </a>
          <button
            type="button"
            onClick={onNavigateTeam}
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Team
          </button>
        </nav>

        <button
          type="button"
          onClick={() => onNavigateAuth('login')}
          className="min-h-[40px] rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Log in
        </button>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-8 pt-12 pb-16 sm:pt-20 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                For Nigerian SMEs &amp; early-stage startups
              </p>
              <h1 className="font-display font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-[1.1] [text-wrap:balance] text-[clamp(2.15rem,4vw,3.35rem)]">
                Become bankable without four separate consultants.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg">
                Turn transfer alerts into verified records, finish CAC &amp; tax steps, and share proof lenders accept.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateAuth('signup')}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  Start free check-in
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onEnterDemo}
                  className="min-h-[44px] inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
                >
                  Explore live demo
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5">
                <div className="rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden aspect-[16/10] flex items-center justify-center">
                  {!heroImgFailed ? (
                    <img
                      src="/src/assets/images/hero_lagos_sme_1796929549778.jpg"
                      alt="Nigerian business founder reviewing her daily sales and bankability records in a Lagos studio"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="p-8 text-center space-y-2">
                      <Building2 className="w-8 h-8 mx-auto text-blue-600" aria-hidden="true" />
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        Nigerian SME &amp; Startup Bankability Workspace
                      </p>
                    </div>
                  )}
                </div>
                <div className="mt-4 grid grid-cols-3 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 tabular-nums">
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Foundations Checked</p>
                    <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      6 Pillars
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Vetted Pros From</p>
                    <p className="font-display text-base font-semibold text-emerald-700 dark:text-emerald-400">
                      ₦15,000
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Copilot Access</p>
                    <p className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      ₦0 – ₦7,000
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Empathetic Workflow */}
        <section
          id="workflow"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-14 sm:py-20 space-y-16">
            <div className="max-w-xl space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
                From scattered alerts to lender-ready proof
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                See what is missing, finish daily tasks, and share verified files.
              </p>
            </div>

            {/* Step 01 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5 space-y-2.5">
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  01. Quick check-in &amp; roadmap
                </h3>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  Answer a short check-in to get a prioritised plan with exact ₦ costs and timelines.
                </p>
              </div>
              <div className="lg:col-span-7">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Sample Prioritised Roadmap</p>
                      <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Lagos Retail SME &amp; Early-Stage Startup
                      </p>
                    </div>
                    <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                      3 Priority Steps
                    </span>
                  </div>
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                    <div className="py-3 flex items-center justify-between gap-4">
                      <span className="text-slate-800 dark:text-slate-200">
                        1. Claim your free FIRS TIN (0% CIT under ₦25M turnover)
                      </span>
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        ₦0 · 1–2 days
                      </span>
                    </div>
                    <div className="py-3 flex items-center justify-between gap-4">
                      <span className="text-slate-800 dark:text-slate-200">
                        2. Forward 4 weeks of WhatsApp alerts &amp; POS slips
                      </span>
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        ₦0 · Daily habit
                      </span>
                    </div>
                    <div className="py-3 flex items-center justify-between gap-4">
                      <span className="text-slate-800 dark:text-slate-200">
                        3. Draft Business Model, Projections &amp; Supply Contract
                      </span>
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        ₦0 · 15 mins
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 02 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 order-2 lg:order-1">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] p-4 sm:p-5">
                  <div className="rounded-lg overflow-hidden border border-slate-200/80 dark:border-slate-800 aspect-[4/3] bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
                    {!workflowImgFailed ? (
                      <img
                        src="/src/assets/images/workflow_whatsapp_receipts_1796929550004.jpg"
                        alt="Smartphone, printed POS terminal receipt, and business ledger on a wooden desk"
                        referrerPolicy="no-referrer"
                        onError={() => setWorkflowImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ReceiptText className="w-8 h-8 text-blue-600" aria-hidden="true" />
                    )}
                  </div>
                </div>
              </div>
              <div className="lg:col-span-5 order-1 lg:order-2 space-y-2.5">
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  02. Daily tasks &amp; effortless bookkeeping
                </h3>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  Paste GTBank, OPay, or Moniepoint alerts or upload receipt photos to build a clean ledger.
                </p>
              </div>
            </div>

            {/* Step 03 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5 space-y-2.5">
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  03. AI drafts &amp; vetted Nigerian experts
                </h3>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  Draft statements, plans, and contracts with AI. Book vetted pros only when formal sign-off is needed.
                </p>
              </div>
              <div className="lg:col-span-7">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] p-5 sm:p-6 space-y-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Funding Match &amp; Expert Preview
                  </p>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    SME Working Capital (₦250k–₦5M) · SMEDAN Grants
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Next step: Get free FIRS TIN or book Ngozi Eze, ACTI from ₦25,000.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: 6 Bankability Pillars */}
        <section
          id="services"
          className="border-t border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-14 sm:py-20 space-y-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
              Six foundations lenders check
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800">
              <div className="bg-white dark:bg-[#111827] p-6 space-y-2">
                <ClipboardCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  1. Gap Check-in
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Spot missing legal, tax, and record foundations fast.
                </p>
              </div>

              <div className="bg-white dark:bg-[#111827] p-6 space-y-2">
                <ReceiptText className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  2. Bookkeeping &amp; Tasks
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Turn bank alerts and receipts into a Naira ledger.
                </p>
              </div>

              <div className="bg-white dark:bg-[#111827] p-6 space-y-2">
                <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  3. Compliance Guides
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Clear steps for CAC, FIRS TIN, and PAYE.
                </p>
              </div>

              <div className="bg-white dark:bg-[#111827] p-6 space-y-2">
                <MessageSquareText className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  4. Docs &amp; Templates
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Draft statements, business plans, models, and contracts.
                </p>
              </div>

              <div className="bg-white dark:bg-[#111827] p-6 space-y-2">
                <Handshake className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  5. Vetted Experts
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Book verified Nigerian pros with upfront pricing.
                </p>
              </div>

              <div className="bg-white dark:bg-[#111827] p-6 space-y-2">
                <FileCheck2 className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  6. Readiness Pack
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Share a consented proof link with banks &amp; investors.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Pricing */}
        <section
          id="pricing"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-8 py-14 sm:py-20 space-y-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Start free, add experts only when needed
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-px rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800">
              <div className="bg-white dark:bg-[#111827] p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    For getting organized
                  </p>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Starter
                  </h3>
                  <p className="font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    ₦0 <span className="text-sm font-normal text-slate-500">/ month</span>
                  </p>
                  <ul className="pt-2 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                    <li>Conversational gap assessment &amp; roadmap</li>
                    <li>Daily business tasks &amp; manual ledger</li>
                    <li>Step-by-step CAC &amp; FIRS compliance guides</li>
                    <li>Funding eligibility checks &amp; Readiness Pack preview</li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateAuth('signup')}
                  className="min-h-[44px] w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-medium text-slate-800 dark:text-slate-100 px-4 py-2 transition-colors"
                >
                  Start free
                </button>
              </div>

              <div className="bg-white dark:bg-[#111827] p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                    For full AI copilot &amp; drafting
                  </p>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Sprout Pro
                  </h3>
                  <p className="font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    ₦7,000 <span className="text-sm font-normal text-slate-500">/ month</span>
                  </p>
                  <ul className="pt-2 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                    <li>WhatsApp alert &amp; receipt OCR extraction</li>
                    <li>Unlimited AI specialist copilot guidance</li>
                    <li>Business plans, business models &amp; legal templates</li>
                    <li>Shareable Lender &amp; Investor Readiness Pack link</li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateAuth('signup')}
                  className="min-h-[44px] w-full rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 transition-colors"
                >
                  Start with Sprout Pro
                </button>
              </div>

              <div className="bg-white dark:bg-[#111827] p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Vetted human professionals
                  </p>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Expert Sign-Off
                  </h3>
                  <p className="font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    ₦15,000+ <span className="text-sm font-normal text-slate-500">starting price</span>
                  </p>
                  <ul className="pt-2 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                    <li>CAC registration &amp; returns (from ₦15,000)</li>
                    <li>CITN tax &amp; TCC filing prep (from ₦25,000)</li>
                    <li>ICAN statement sign-off &amp; legal review (₦35,000)</li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={onEnterDemo}
                  className="min-h-[44px] w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-medium text-slate-800 dark:text-slate-100 px-4 py-2 transition-colors"
                >
                  Preview expert directory
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: FAQ & Closing CTA */}
        <section
          id="faq"
          className="border-t border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19]"
        >
          <div className="max-w-4xl mx-auto px-4 sm:px-8 py-14 sm:py-20 space-y-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Common questions
            </h2>

            <dl className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
              <div className="py-4 space-y-1">
                <dt className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Who is Sprout for?
                </dt>
                <dd className="text-sm text-slate-600 dark:text-slate-300">
                  Both informal traders getting registered and registered SMEs or startups preparing for loans, grants, or investors.
                </dd>
              </div>
              <div className="py-4 space-y-1">
                <dt className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Does Sprout replace accountants and lawyers?
                </dt>
                <dd className="text-sm text-slate-600 dark:text-slate-300">
                  No—Sprout automates daily prep and first drafts, then connects you to vetted pros for formal filing and sign-off.
                </dd>
              </div>
              <div className="py-4 space-y-1">
                <dt className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Does Sprout guarantee a loan?
                </dt>
                <dd className="text-sm text-slate-600 dark:text-slate-300">
                  No. Sprout prepares your records and Readiness Pack; lenders and investors make final funding decisions.
                </dd>
              </div>
            </dl>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Start your 2-minute check-in
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Create a free account or open the live demo workspace.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateAuth('signup')}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-5 py-2.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Create free account
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] px-4 sm:px-8 py-6">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            <span className="font-display font-semibold text-slate-700 dark:text-slate-300">
              Sprout
            </span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span className="text-slate-500 dark:text-slate-400">
              Bankability Copilot for Nigerian SMEs &amp; Startups
            </span>
          </div>
          <div className="flex items-center gap-5 text-sm text-slate-600 dark:text-slate-400">
            <button
              type="button"
              onClick={onEnterDemo}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              Demo workspace
            </button>
            <button
              type="button"
              onClick={onNavigateTeam}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              Team
            </button>
            <button
              type="button"
              onClick={() => onNavigateAuth('signup')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              Create account
            </button>
            <button
              type="button"
              onClick={() => onNavigateAuth('login')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              Log in
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
