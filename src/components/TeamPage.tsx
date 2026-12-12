import { ArrowLeft, ArrowUpRight } from 'lucide-react';

interface TeamMember {
  name: string;
  initials: string;
  role: string;
  links: Array<{
    platform: 'github' | 'linkedin';
    handle: string;
    href: string;
    label: string;
  }>;
}

const BUILDERS: TeamMember[] = [
  {
    name: 'Akolo Bulus',
    initials: 'AB',
    role: 'Lead · Full-stack & AI Router',
    links: [
      {
        platform: 'github',
        handle: '@akolobulus',
        href: 'https://github.com/akolobulus',
        label: 'Akolo Bulus on GitHub',
      },
      {
        platform: 'linkedin',
        handle: 'in/akolo-bulus',
        href: 'https://www.linkedin.com/in/akolo-bulus',
        label: 'Akolo Bulus on LinkedIn',
      },
    ],
  },
  {
    name: 'Prisca Ifedi',
    initials: 'PI',
    role: 'Builder · SME Product & Research',
    links: [
      {
        platform: 'github',
        handle: '@Priscachisomifedi',
        href: 'https://github.com/Priscachisomifedi',
        label: 'Prisca Ifedi on GitHub',
      },
    ],
  },
  {
    name: 'Sadisu Umar',
    initials: 'SU',
    role: 'Builder · Bookkeeping & Readiness',
    links: [],
  },
];

function GitHubIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
      />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  );
}

interface TeamPageProps {
  onNavigateLanding: (sectionId?: string) => void;
  onNavigateAuth: (mode: 'login' | 'signup') => void;
}

export function TeamPage({ onNavigateLanding, onNavigateAuth }: TeamPageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFB] dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#111827]/95 backdrop-blur-xs px-4 sm:px-8 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigateLanding()}
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
        >
          Sprout
        </button>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <button
            type="button"
            onClick={() => onNavigateLanding('workflow')}
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            How it helps
          </button>
          <button
            type="button"
            onClick={() => onNavigateLanding('services')}
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Services
          </button>
          <button
            type="button"
            onClick={() => onNavigateLanding('pricing')}
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Pricing
          </button>
          <button
            type="button"
            onClick={() => onNavigateLanding('faq')}
            className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            FAQ
          </button>
          <span
            aria-current="page"
            className="text-slate-900 dark:text-white underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            Team
          </span>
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
        <section className="max-w-5xl mx-auto px-4 sm:px-8 py-12 sm:py-20 space-y-10">
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => onNavigateLanding()}
              className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to landing page
            </button>

            <div className="max-w-2xl space-y-2.5">
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
                Team
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                Built by ATF Team Discreet with Nigerian accountants and pilot SMEs.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-px rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800">
            {BUILDERS.map((member) => (
              <article
                key={member.name}
                className="bg-white dark:bg-[#111827] p-6 sm:p-7 flex flex-col justify-between gap-6"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    aria-hidden="true"
                    className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 font-display text-xs font-semibold flex items-center justify-center shrink-0"
                  >
                    {member.initials}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {member.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {member.role}
                    </p>
                  </div>
                </div>

                {member.links.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col gap-2">
                    {member.links.map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={link.label}
                        className="group min-h-[36px] inline-flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors rounded focus-visible:outline-2 focus-visible:outline-blue-600"
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          {link.platform === 'github' ? <GitHubIcon /> : <LinkedInIcon />}
                          <span className="truncate font-mono">{link.handle}</span>
                        </span>
                        <ArrowUpRight
                          className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 shrink-0 transition-colors"
                          aria-hidden="true"
                        />
                      </a>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-[#FAFAFB] dark:bg-[#0B0F19] px-4 sm:px-8 py-6">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            <button
              type="button"
              onClick={() => onNavigateLanding()}
              className="font-display font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Sprout
            </button>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span className="text-slate-500 dark:text-slate-400">
              Built for Nigerian SMEs by ATF Team Discreet
            </span>
          </div>
          <div className="flex items-center gap-5 text-sm text-slate-600 dark:text-slate-400">
            <button
              type="button"
              onClick={() => onNavigateLanding()}
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              Landing page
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
