import {
  BookOpenCheck,
  Building2,
  ClipboardCheck,
  Compass,
  FileCheck2,
  FileText,
  Handshake,
  LayoutDashboard,
  MessageSquareText,
  Plus,
  ReceiptText,
  Settings,
  X,
} from 'lucide-react';
import type { SmeBusiness, WorkspaceSection } from '../types/sprout';

interface SidebarProps {
  businesses: SmeBusiness[];
  businessesLoading: boolean;
  activeBusiness: SmeBusiness | null;
  activeSection: WorkspaceSection;
  openActionsCount: number;
  txCount: number;
  docsCount: number;
  expertRequestsCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectSection: (section: WorkspaceSection) => void;
  onSelectBusiness: (businessId: string) => void;
  onStartNewBusiness: () => void;
  onStartTour: () => void;
}

export function Sidebar({
  businesses,
  businessesLoading,
  activeBusiness,
  activeSection,
  openActionsCount,
  txCount,
  docsCount,
  expertRequestsCount,
  mobileOpen,
  onCloseMobile,
  onSelectSection,
  onSelectBusiness,
  onStartNewBusiness,
  onStartTour,
}: SidebarProps) {
  const navItems: Array<{
    id: WorkspaceSection;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: string;
  }> = [
    {
      id: 'chat',
      label: 'AI Copilot',
      icon: MessageSquareText,
    },
    {
      id: 'ledger',
      label: 'Bookkeeping & Ledger',
      icon: ReceiptText,
      badge: txCount > 0 ? String(txCount) : undefined,
    },
    {
      id: 'assessment',
      label: 'Check-in & Roadmap',
      icon: ClipboardCheck,
      badge: openActionsCount > 0 ? String(openActionsCount) : undefined,
    },
    {
      id: 'compliance',
      label: 'Compliance Guide',
      icon: BookOpenCheck,
    },
    {
      id: 'docs',
      label: 'Docs & Templates',
      icon: FileText,
      badge: docsCount > 0 ? String(docsCount) : undefined,
    },
    {
      id: 'readiness',
      label: 'Readiness Pack',
      icon: FileCheck2,
    },
    {
      id: 'overview',
      label: 'Today & Tasks',
      icon: LayoutDashboard,
    },
    {
      id: 'experts',
      label: 'Vetted Experts',
      icon: Handshake,
      badge: expertRequestsCount > 0 ? String(expertRequestsCount) : undefined,
    },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#F4F5F7] dark:bg-[#0F1523] border-r border-slate-200 dark:border-slate-800">
      <div className="px-4 pt-4 pb-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400">
            Business profile
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onStartNewBusiness();
                onCloseMobile();
              }}
              className="min-h-[34px] inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              New business
            </button>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="lg:hidden min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {businessesLoading ? (
          <div className="h-10 rounded-lg bg-slate-200/70 dark:bg-slate-800/70 animate-pulse" />
        ) : businesses.length > 0 && activeBusiness ? (
          <div>
            <label htmlFor="business-switcher" className="sr-only">
              Select active business
            </label>
            <div className="relative flex items-center">
              <Building2
                className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <select
                id="business-switcher"
                value={activeBusiness.id}
                onChange={(e) => {
                  onSelectBusiness(e.target.value);
                  onCloseMobile();
                }}
                className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] pl-9 pr-3 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 truncate"
              >
                {businesses.map((biz) => (
                  <option key={biz.id} value={biz.id}>
                    {biz.name}
                  </option>
                ))}
              </select>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              {activeBusiness.sector} · {activeBusiness.location}
            </p>
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Explore any tool below or run a check-in.
          </p>
        )}
      </div>

      <nav aria-label="Workspace sections" className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-tour-section={item.id}
              onClick={() => {
                onSelectSection(item.id);
                onCloseMobile();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full min-h-[40px] flex items-center justify-between gap-2.5 rounded-lg px-3 py-1.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                isActive
                  ? 'bg-white dark:bg-[#1A2234] text-slate-900 dark:text-white font-semibold shadow-2xs border border-slate-200/80 dark:border-slate-700/80'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 font-medium border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && (
                <span
                  className={`text-xs font-mono tabular-nums shrink-0 ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400 font-semibold'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
        <button
          type="button"
          onClick={() => {
            onSelectSection('profile');
            onCloseMobile();
          }}
          aria-current={activeSection === 'profile' ? 'page' : undefined}
          className={`w-full min-h-[40px] flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
            activeSection === 'profile'
              ? 'bg-white dark:bg-[#1A2234] text-slate-900 dark:text-white font-semibold shadow-2xs border border-slate-200/80 dark:border-slate-700/80'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 font-medium border border-transparent'
          }`}
        >
          <Settings
            className={`w-4 h-4 shrink-0 ${
              activeSection === 'profile'
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-400 dark:text-slate-500'
            }`}
            aria-hidden="true"
          />
          <span className="truncate">Profile &amp; Settings</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onStartTour();
            onCloseMobile();
          }}
          className="w-full min-h-[38px] flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Take app tour</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-72 shrink-0 h-full">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
