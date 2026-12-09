import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityLog } from './components/ActivityLog';
import { AnalyseTab } from './components/AnalyseTab';
import { AuthPages } from './components/AuthPages';
import { HeroShieldGraphic } from './components/HeroShieldGraphic';
import { HideTab, type HideOutputPayload } from './components/HideTab';
import { HowItWorksTab } from './components/HowItWorksTab';
import {
  AlertTriangleIcon,
  ChevronDownIcon,
  CloseIcon,
  EyeSlashIcon,
  HouseIcon,
  InfoCircleIcon,
  LogOutIcon,
  MagnifierIcon,
  MenuIcon,
  ShieldLockLogo,
  ShieldOutlineIcon,
  SpinnerIcon,
} from './components/Icons';
import { RevealTab } from './components/RevealTab';
import { SuccessStrip } from './components/SuccessStrip';
import { ToastContainer, type ToastMessage } from './components/ToastContainer';
import { AuthProvider, useAuth, type AuthUser } from './contexts/AuthContext';
import {
  clearRecentActivity,
  loadRecentActivity,
  saveRecentActivity,
  type ActivityAction,
  type ActivityEntry,
  type ActivityStatus,
} from './lib/activity';
import { runStegoSelfTests } from './lib/stego';

type TabId = 'hide' | 'reveal' | 'analyse' | 'how-it-works';
type NavId = 'home' | 'hide' | 'extract' | 'about';

const WORKSPACE_TABS: { id: TabId; label: string }[] = [
  { id: 'hide', label: 'Hide Message' },
  { id: 'reveal', label: 'Extract Message' },
  { id: 'analyse', label: 'Analyse Image' },
  { id: 'how-it-works', label: 'How It Works' },
];

interface AuthenticatedWorkspaceProps {
  user: AuthUser;
  isDemoMode: boolean;
  onLogout: () => Promise<void>;
}

function AuthenticatedWorkspace({
  user,
  isDemoMode,
  onLogout,
}: AuthenticatedWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<TabId>('hide');
  const [activeNav, setActiveNav] = useState<NavId>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [submitSignals, setSubmitSignals] = useState({ hide: 0, reveal: 0, analyse: 0 });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [activities, setActivities] = useState<ActivityEntry[]>(() => loadRecentActivity());
  const [hideOutput, setHideOutput] = useState<HideOutputPayload | null>(null);
  const workspaceRef = useRef<HTMLElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const logActivity = useCallback(
    (action: ActivityAction, summary: string, status: ActivityStatus) => {
      setActivities((prev) => {
        const entry: ActivityEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          action,
          summary,
          status,
          timestamp: Date.now(),
        };
        const next = [entry, ...prev].slice(0, 5);
        saveRecentActivity(next);
        return next;
      });
    },
    []
  );

  const handleClearActivity = () => {
    clearRecentActivity();
    setActivities([]);
  };

  // Close user menu on outside click
  useEffect(() => {
    if (!userMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [userMenuOpen]);

  // Global keyboard shortcuts: Ctrl+Enter submits active tab, Esc dismisses toasts / closes menus
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setToasts((prev) => (prev.length > 0 ? [] : prev));
        setMobileMenuOpen(false);
        setUserMenuOpen(false);
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        if (activeTab === 'hide' || activeTab === 'reveal' || activeTab === 'analyse') {
          event.preventDefault();
          setSubmitSignals((prev) => ({
            ...prev,
            [activeTab]: prev[activeTab] + 1,
          }));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab]);

  const handleLogoutClick = async () => {
    setLoggingOut(true);
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
    setHideOutput(null);
    setToasts([]);
    await onLogout();
  };

  const handleNavClick = (nav: NavId) => {
    setActiveNav(nav);
    setMobileMenuOpen(false);

    if (nav === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (nav === 'hide') {
      setActiveTab('hide');
    } else if (nav === 'extract') {
      setActiveTab('reveal');
    } else if (nav === 'about') {
      setActiveTab('how-it-works');
    }
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleTabSelect = (tabId: TabId) => {
    setActiveTab(tabId);
    if (tabId === 'hide') setActiveNav('hide');
    else if (tabId === 'reveal') setActiveNav('extract');
    else if (tabId === 'how-it-works') setActiveNav('about');
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const nextTab = WORKSPACE_TABS[(index + 1) % WORKSPACE_TABS.length];
      handleTabSelect(nextTab.id);
      document.getElementById(`tab-${nextTab.id}`)?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevTab = WORKSPACE_TABS[(index - 1 + WORKSPACE_TABS.length) % WORKSPACE_TABS.length];
      handleTabSelect(prevTab.id);
      document.getElementById(`tab-${prevTab.id}`)?.focus();
    }
  };

  function renderTabIcon(id: TabId) {
    switch (id) {
      case 'hide':
        return <EyeSlashIcon className="w-4 h-4 shrink-0" />;
      case 'reveal':
        return <MagnifierIcon className="w-4 h-4 shrink-0" />;
      case 'analyse':
        return <ShieldOutlineIcon className="w-4 h-4 shrink-0" />;
      case 'how-it-works':
        return <InfoCircleIcon className="w-4 h-4 shrink-0" />;
    }
  }

  const navItems: { id: NavId; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'Home', icon: <HouseIcon className="w-4 h-4" /> },
    { id: 'hide', label: 'Hide Message', icon: <EyeSlashIcon className="w-4 h-4" /> },
    { id: 'extract', label: 'Extract Message', icon: <MagnifierIcon className="w-4 h-4" /> },
    { id: 'about', label: 'About', icon: <InfoCircleIcon className="w-4 h-4" /> },
  ];

  const userInitial = (user.displayName.trim().charAt(0) || user.email.charAt(0) || 'P').toUpperCase();

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-hidden text-[#e8eefc]">
      {/* Faint scattered pixel squares near top-right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-16 right-4 sm:right-12 z-0 opacity-45"
      >
        <div className="grid grid-cols-6 gap-2.5">
          <span className="h-3 w-3 rounded-[2px] bg-[#6d3ff0]/20" />
          <span className="h-3 w-3 rounded-[2px] bg-transparent" />
          <span className="h-3 w-3 rounded-[2px] bg-[#22d3ee]/15" />
          <span className="h-3 w-3 rounded-[2px] bg-[#4f6df5]/25" />
          <span className="h-3 w-3 rounded-[2px] bg-transparent" />
          <span className="h-3 w-3 rounded-[2px] bg-[#6d3ff0]/30" />
          <span className="h-3 w-3 rounded-[2px] bg-transparent" />
          <span className="h-3 w-3 rounded-[2px] bg-[#22d3ee]/20" />
          <span className="h-3 w-3 rounded-[2px] bg-transparent" />
          <span className="h-3 w-3 rounded-[2px] bg-[#6d3ff0]/20" />
          <span className="h-3 w-3 rounded-[2px] bg-[#22d3ee]/25" />
          <span className="h-3 w-3 rounded-[2px] bg-[#4f6df5]/20" />
          <span className="h-3 w-3 rounded-[2px] bg-transparent" />
          <span className="h-3 w-3 rounded-[2px] bg-transparent" />
          <span className="h-3 w-3 rounded-[2px] bg-[#4f6df5]/20" />
          <span className="h-3 w-3 rounded-[2px] bg-transparent" />
          <span className="h-3 w-3 rounded-[2px] bg-[#6d3ff0]/25" />
          <span className="h-3 w-3 rounded-[2px] bg-[#22d3ee]/15" />
        </div>
      </div>

      {/* Full-width Top Navigation Bar */}
      <header className="sticky top-0 z-40 w-full border-b border-[#3867d6]/25 bg-[#060b1f]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Left: Shield logo + PIXEL VAULT wordmark + thin vertical divider + centre-left nav links */}
          <div className="flex items-center gap-4 lg:gap-5 min-w-0">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick('home');
              }}
              className="flex items-center gap-2.5 shrink-0 whitespace-nowrap"
            >
              <ShieldLockLogo className="w-8 h-8 shrink-0" />
              <span className="text-base sm:text-lg font-extrabold tracking-wide uppercase">
                <span className="text-white">PIXEL </span>
                <span className="bg-gradient-to-r from-[#22d3ee] to-[#4f6df5] bg-clip-text text-transparent">
                  VAULT
                </span>
              </span>
            </a>

            <span
              aria-hidden="true"
              className="hidden md:inline-block h-5 w-px bg-[#3867d6]/35 shrink-0"
            />

            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-4 lg:gap-5">
              {navItems.map((item) => {
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`relative inline-flex items-center gap-1.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive ? 'text-white' : 'text-[#8fa0c4] hover:text-[#e8eefc]'
                    }`}
                  >
                    <span className={isActive ? 'text-[#22d3ee]' : ''}>{item.icon}</span>
                    <span>{item.label}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="pv-nav-active-underline absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#22d3ee]"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Far right: Local & Secure pill badge + User Menu + mobile menu toggle */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[#22c55e]/35 bg-[#22c55e]/10 px-3 py-1 text-xs font-medium text-[#22c55e] whitespace-nowrap shrink-0">
              <span className="h-2 w-2 rounded-full bg-[#22c55e] shadow-[0_0_8px_#22c55e]" aria-hidden="true" />
              <span>Local &amp; Secure</span>
            </div>

            {/* User Menu */}
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                aria-label="Account menu"
                onClick={() => setUserMenuOpen((open) => !open)}
                className="inline-flex items-center gap-2 rounded-full border border-[#3867d6]/40 bg-[#0f1a38]/90 py-1 pl-1.5 pr-2.5 text-xs font-medium text-[#e8eefc] hover:border-[#22d3ee]/60 transition-colors whitespace-nowrap shrink-0"
              >
                <span className="pv-primary-gradient flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white shrink-0">
                  {userInitial}
                </span>
                <span className="hidden lg:inline max-w-[120px] truncate">
                  {user.displayName}
                </span>
                <ChevronDownIcon
                  className={`w-3.5 h-3.5 text-[#8fa0c4] transition-transform duration-150 ${
                    userMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  aria-label="User account details"
                  className="absolute right-0 mt-2 w-64 rounded-2xl border border-[#5c72d7]/40 bg-[#0f1a38]/95 p-3 shadow-[0_18px_40px_rgba(3,7,22,0.85)] backdrop-blur-md z-50"
                >
                  <div className="flex items-center gap-3 border-b border-[#3867d6]/25 pb-3">
                    <span className="pv-primary-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white">
                      {userInitial}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {user.displayName}
                      </p>
                      <p className="truncate text-xs text-[#8fa0c4]">{user.email}</p>
                    </div>
                  </div>

                  <div className="pt-2.5">
                    <button
                      type="button"
                      role="menuitem"
                      disabled={loggingOut}
                      onClick={() => void handleLogoutClick()}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/15 hover:text-red-200 transition-colors"
                    >
                      <LogOutIcon className="w-4 h-4 shrink-0" />
                      <span>{loggingOut ? 'Logging out...' : 'Log out'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center rounded-lg border border-[#3867d6]/35 bg-[#0f1a38] p-2 text-[#e8eefc] hover:border-[#22d3ee]/60 transition-colors"
            >
              {mobileMenuOpen ? <CloseIcon className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile collapsed navigation drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[#3867d6]/25 bg-[#080f29]/95 px-4 py-3 space-y-1.5"
          >
            {navItems.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#13224a] text-white border border-[#22d3ee]/35'
                      : 'text-[#8fa0c4] hover:bg-[#0f1a38] hover:text-[#e8eefc]'
                  }`}
                >
                  <span className={isActive ? 'text-[#22d3ee]' : ''}>{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}

            <div className="pt-2 mt-2 border-t border-[#3867d6]/25 flex items-center justify-between gap-2 px-1">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">{user.displayName}</p>
                <p className="truncate text-[11px] text-[#8fa0c4]">{user.email}</p>
              </div>
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => void handleLogoutClick()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 shrink-0"
              >
                <LogOutIcon className="w-3.5 h-3.5" />
                <span>Log out</span>
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* Main Content Container */}
      <div className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-12 space-y-8">
        {isDemoMode && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-xl border border-amber-400/45 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200"
          >
            <AlertTriangleIcon className="w-4 h-4 shrink-0 text-amber-300" />
            <span>
              <strong className="font-semibold text-amber-100">Demo login, not secure</strong> — Signed in locally using browser storage (name and email only).
            </span>
          </div>
        )}

        {/* Hero Section */}
        <section className="flex flex-col md:flex-row items-center justify-between gap-8 py-2 sm:py-4">
          <div className="max-w-2xl space-y-3 text-center md:text-left">
            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-tight leading-[1.12] text-white">
              Hide secrets{' '}
              <span className="bg-gradient-to-r from-[#22d3ee] via-[#4f6df5] to-[#7c3aed] bg-clip-text text-transparent">
                in plain sight.
              </span>
            </h1>
            <p className="text-base sm:text-lg font-light text-[#8fa0c4]">
              Encode and recover private messages inside ordinary images.
            </p>
          </div>

          <div className="hidden md:flex shrink-0">
            <HeroShieldGraphic />
          </div>
        </section>

        {/* Main Card with Tabs */}
        <main ref={workspaceRef} id="workspace" className="pv-card overflow-hidden">
          <div className="border-b border-[#3867d6]/25 bg-[#0a132e]/70 px-4 pt-4 pb-3 sm:px-6">
            <div
              role="tablist"
              aria-label="Pixel Vault tools"
              className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2"
            >
              {WORKSPACE_TABS.map((tab, idx) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`tab-${tab.id}`}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    aria-controls={`panel-${tab.id}`}
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => handleTabSelect(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all duration-200 whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'pv-tab-active text-white'
                        : 'border border-[#3867d6]/30 bg-[#081026] text-[#8fa0c4] hover:border-[#22d3ee]/45 hover:text-[#e8eefc]'
                    }`}
                  >
                    <span className={isActive ? 'text-white' : 'text-[#22d3ee]/80'}>
                      {renderTabIcon(tab.id)}
                    </span>
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 sm:p-6 lg:p-8">
            <div
              role="tabpanel"
              id="panel-hide"
              aria-labelledby="tab-hide"
              hidden={activeTab !== 'hide'}
            >
              <HideTab
                greetingName={user.firstName}
                onToast={addToast}
                onLogActivity={logActivity}
                onOutputChange={setHideOutput}
                submitSignal={submitSignals.hide}
              />
            </div>

            <div
              role="tabpanel"
              id="panel-reveal"
              aria-labelledby="tab-reveal"
              hidden={activeTab !== 'reveal'}
            >
              <RevealTab
                onToast={addToast}
                onLogActivity={logActivity}
                submitSignal={submitSignals.reveal}
              />
            </div>

            <div
              role="tabpanel"
              id="panel-analyse"
              aria-labelledby="tab-analyse"
              hidden={activeTab !== 'analyse'}
            >
              <AnalyseTab
                onToast={addToast}
                onLogActivity={logActivity}
                submitSignal={submitSignals.analyse}
              />
            </div>

            <div
              role="tabpanel"
              id="panel-how-it-works"
              aria-labelledby="tab-how-it-works"
              hidden={activeTab !== 'how-it-works'}
            >
              <HowItWorksTab />
            </div>
          </div>
        </main>

        {/* Success Strip below the main card */}
        {activeTab === 'hide' && hideOutput && (
          <SuccessStrip output={hideOutput} onToast={addToast} />
        )}

        {/* Recent Activity */}
        <ActivityLog entries={activities} onClear={handleClearActivity} />
      </div>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[#3867d6]/20 bg-[#05091a]/80 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-4">
          {/* Centre divider line with PIXEL VAULT • LSB + AES */}
          <div className="flex items-center gap-4">
            <span className="h-px flex-1 bg-[#3867d6]/25" aria-hidden="true" />
            <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#8fa0c4] whitespace-nowrap">
              PIXEL VAULT &nbsp;•&nbsp; LSB + AES
            </span>
            <span className="h-px flex-1 bg-[#3867d6]/25" aria-hidden="true" />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-[#8fa0c4]">
              <ShieldOutlineIcon className="w-4 h-4 text-[#22d3ee] shrink-0" />
              <span className="italic">Secure Today. Private Tomorrow.</span>
            </div>

            {/* Bottom-right cluster of blue/purple pixel squares */}
            <div aria-hidden="true" className="grid grid-cols-4 gap-1 opacity-75 shrink-0">
              <span className="h-2 w-2 rounded-[1px] bg-transparent" />
              <span className="h-2 w-2 rounded-[1px] bg-[#6d3ff0]/60" />
              <span className="h-2 w-2 rounded-[1px] bg-[#22d3ee]/50" />
              <span className="h-2 w-2 rounded-[1px] bg-[#4f6df5]/70" />
              <span className="h-2 w-2 rounded-[1px] bg-[#22d3ee]/45" />
              <span className="h-2 w-2 rounded-[1px] bg-[#4f6df5]/60" />
              <span className="h-2 w-2 rounded-[1px] bg-[#6d3ff0]/80" />
              <span className="h-2 w-2 rounded-[1px] bg-[#22d3ee]/70" />
            </div>
          </div>
        </div>
      </footer>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

function PixelVaultGate() {
  const { user, authReady, isDemoMode, holdAuthEntrance, logout } = useAuth();
  const selfTestRanRef = useRef(false);

  // Run browser console self-test suite once on startup
  useEffect(() => {
    if (selfTestRanRef.current) return;
    selfTestRanRef.current = true;
    const timer = window.setTimeout(() => {
      void runStegoSelfTests();
    }, 150);
    return () => window.clearTimeout(timer);
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-[#e8eefc]">
        <ShieldLockLogo className="w-12 h-12" />
        <div className="flex items-center gap-2.5 text-sm text-[#8fa0c4]">
          <SpinnerIcon className="w-4 h-4 text-[#22d3ee]" />
          <span>Checking session...</span>
        </div>
      </div>
    );
  }

  if (!user || holdAuthEntrance) {
    return <AuthPages />;
  }

  return (
    <AuthenticatedWorkspace
      key={user.uid}
      user={user}
      isDemoMode={isDemoMode}
      onLogout={logout}
    />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <PixelVaultGate />
    </AuthProvider>
  );
}
