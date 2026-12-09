import { useId, useMemo, useState } from 'react';
import { AuthOperationError, useAuth } from '../contexts/AuthContext';
import { HeroShieldGraphic } from './HeroShieldGraphic';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeSlashIcon,
  GoogleIcon,
  LockIcon,
  MailIcon,
  ShieldLockLogo,
  ShieldOutlineIcon,
  SpinnerIcon,
  UserIcon,
} from './Icons';

type AuthView = 'login' | 'signup' | 'forgot';

interface PasswordStrength {
  score: number;
  label: 'Weak' | 'Fair' | 'Good' | 'Strong';
  barClass: string;
  textClass: string;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function meetsPasswordPolicy(pw: string): boolean {
  return pw.length >= 8 && /[A-Za-z]/.test(pw) && /\d/.test(pw);
}

function evaluatePasswordStrength(pw: string): PasswordStrength {
  let points = 0;
  if (pw.length >= 8) points++;
  if (pw.length >= 12) points++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) points++;
  if (/\d/.test(pw)) points++;
  if (/[^A-Za-z0-9]/.test(pw)) points++;

  if (points <= 1 || !meetsPasswordPolicy(pw)) {
    return { score: 1, label: 'Weak', barClass: 'bg-red-500', textClass: 'text-red-400' };
  }
  if (points === 2) {
    return { score: 2, label: 'Fair', barClass: 'bg-amber-400', textClass: 'text-amber-300' };
  }
  if (points === 3 || points === 4) {
    return { score: 3, label: 'Good', barClass: 'bg-[#22d3ee]', textClass: 'text-[#22d3ee]' };
  }
  return { score: 4, label: 'Strong', barClass: 'bg-[#22c55e]', textClass: 'text-[#22c55e]' };
}

export function AuthPages() {
  const {
    isDemoMode,
    demoReason,
    enableDemoMode,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    sendPasswordReset,
  } = useAuth();

  const [view, setView] = useState<AuthView>('login');

  // Login state
  const loginEmailId = useId();
  const loginPasswordId = useId();
  const rememberId = useId();
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loginErrors, setLoginErrors] = useState<{
    email?: string;
    password?: string;
    form?: string;
  }>({});

  // Sign-up state
  const signupNameId = useId();
  const signupEmailId = useId();
  const signupPasswordId = useId();
  const signupConfirmId = useId();
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirm, setSignupConfirm] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showSignupConfirm, setShowSignupConfirm] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState<string | null>(null);
  const [signupErrors, setSignupErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirm?: string;
    form?: string;
  }>({});

  // Forgot password state
  const forgotEmailId = useId();
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [offerDemoSwitch, setOfferDemoSwitch] = useState(false);

  const signupStrength = useMemo(
    () => (signupPassword.length > 0 ? evaluatePasswordStrength(signupPassword) : null),
    [signupPassword]
  );

  const switchView = (next: AuthView) => {
    setView(next);
    setLoginErrors({});
    setSignupErrors({});
    setSignupSuccess(null);
    setForgotError(null);
    setForgotSuccess(null);
    setOfferDemoSwitch(false);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { email?: string; password?: string; form?: string } = {};

    if (!loginEmail.trim()) {
      errs.email = 'Email address is required.';
    } else if (!isValidEmail(loginEmail)) {
      errs.email = 'Please enter a valid email address.';
    }

    if (!loginPassword) {
      errs.password = 'Password is required.';
    }

    if (errs.email || errs.password) {
      setLoginErrors(errs);
      return;
    }

    setLoginErrors({});
    setOfferDemoSwitch(false);
    setSubmitting(true);
    try {
      await signInWithEmail(loginEmail, loginPassword, rememberMe);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      setLoginErrors({ form: msg });
      if (err instanceof AuthOperationError && err.offerDemoFallback) {
        setOfferDemoSwitch(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoginErrors({});
    setOfferDemoSwitch(false);
    setGoogleSubmitting(true);
    try {
      await signInWithGoogle(rememberMe);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setLoginErrors({ form: msg });
      if (err instanceof AuthOperationError && err.offerDemoFallback) {
        setOfferDemoSwitch(true);
      }
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: {
      name?: string;
      email?: string;
      password?: string;
      confirm?: string;
      form?: string;
    } = {};

    if (!signupName.trim()) {
      errs.name = 'Full name is required.';
    }
    if (!signupEmail.trim()) {
      errs.email = 'Email address is required.';
    } else if (!isValidEmail(signupEmail)) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!signupPassword) {
      errs.password = 'Password is required.';
    } else if (!meetsPasswordPolicy(signupPassword)) {
      errs.password = 'Password must be at least 8 characters and include a letter and a number.';
    }
    if (!signupConfirm) {
      errs.confirm = 'Please confirm your password.';
    } else if (signupPassword !== signupConfirm) {
      errs.confirm = 'Passwords do not match.';
    }

    if (errs.name || errs.email || errs.password || errs.confirm) {
      setSignupErrors(errs);
      return;
    }

    setSignupErrors({});
    setOfferDemoSwitch(false);
    setSubmitting(true);
    try {
      await signUpWithEmail(signupName, signupEmail, signupPassword, async () => {
        setSignupSuccess('Account created successfully! Entering Pixel Vault...');
        await new Promise((resolve) => window.setTimeout(resolve, 1000));
      });
    } catch (err) {
      setSignupSuccess(null);
      const msg = err instanceof Error ? err.message : 'Unable to create account.';
      if (msg.toLowerCase().includes('already exists')) {
        setSignupErrors({ email: msg });
      } else if (msg.toLowerCase().includes('weak')) {
        setSignupErrors({ password: msg });
      } else {
        setSignupErrors({ form: msg });
      }
      if (err instanceof AuthOperationError && err.offerDemoFallback) {
        setOfferDemoSwitch(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    setForgotSuccess(null);
    setOfferDemoSwitch(false);

    if (!forgotEmail.trim()) {
      setForgotError('Email address is required.');
      return;
    }
    if (!isValidEmail(forgotEmail)) {
      setForgotError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      await sendPasswordReset(forgotEmail);
      setForgotSuccess(
        isDemoMode
          ? 'Demo mode is active: no email was sent, and you can sign in directly with any email and password.'
          : 'If an account exists for that email, a password reset link has been sent. Please check your inbox.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send reset link.';
      setForgotError(msg);
      if (err instanceof AuthOperationError && err.offerDemoFallback) {
        setOfferDemoSwitch(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center overflow-x-hidden px-4 py-8 sm:px-6 lg:px-8 text-[#e8eefc]">
      {/* Faint scattered pixel squares near top-right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-10 right-6 sm:right-14 z-0 opacity-45"
      >
        <div className="grid grid-cols-5 gap-2.5">
          <span className="h-3 w-3 rounded-[2px] bg-[#6d3ff0]/25" />
          <span className="h-3 w-3 rounded-[2px] bg-transparent" />
          <span className="h-3 w-3 rounded-[2px] bg-[#22d3ee]/20" />
          <span className="h-3 w-3 rounded-[2px] bg-[#4f6df5]/25" />
          <span className="h-3 w-3 rounded-[2px] bg-[#6d3ff0]/30" />
          <span className="h-3 w-3 rounded-[2px] bg-transparent" />
          <span className="h-3 w-3 rounded-[2px] bg-[#22d3ee]/25" />
          <span className="h-3 w-3 rounded-[2px] bg-transparent" />
          <span className="h-3 w-3 rounded-[2px] bg-[#6d3ff0]/25" />
          <span className="h-3 w-3 rounded-[2px] bg-[#22d3ee]/20" />
        </div>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-5xl space-y-5">
        {/* Demo mode visible warning banner */}
        {isDemoMode && (
          <div
            role="status"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border border-amber-400/45 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-200 shadow-[0_0_24px_rgba(245,158,11,0.12)]"
          >
            <div className="flex items-start sm:items-center gap-2.5">
              <AlertTriangleIcon className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-amber-300" />
              <span>
                <strong className="font-semibold text-amber-100">Demo login, not secure</strong>
                {demoReason ? ` — ${demoReason} ` : ' — '}
                Local-only session storing name and email in this browser.
              </span>
            </div>
          </div>
        )}

        {/* Centered two-column glass card */}
        <main className="pv-card overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* LEFT COLUMN: Shield Logo, Glowing Shield Illustration, Tagline */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-[#3867d6]/25 bg-[#0a132e]/75 p-6 sm:p-8">
              <div className="flex items-center gap-2.5">
                <ShieldLockLogo className="w-8 h-8 shrink-0" />
                <span className="text-lg font-extrabold tracking-wide uppercase">
                  <span className="text-white">PIXEL </span>
                  <span className="bg-gradient-to-r from-[#22d3ee] to-[#4f6df5] bg-clip-text text-transparent">
                    VAULT
                  </span>
                </span>
              </div>

              <div className="hidden sm:flex justify-center py-2">
                <HeroShieldGraphic />
              </div>

              <div className="space-y-2.5">
                <p className="text-base font-semibold text-white">
                  Hide secrets{' '}
                  <span className="bg-gradient-to-r from-[#22d3ee] to-[#7c3aed] bg-clip-text text-transparent">
                    in plain sight.
                  </span>
                </p>
                <p className="text-xs leading-relaxed text-[#8fa0c4]">
                  Encode and recover private messages inside ordinary PNG images using lossless LSB steganography and optional AES-256-GCM encryption.
                </p>
                <div className="flex items-center gap-2 pt-1 text-xs text-[#8fa0c4]">
                  <ShieldOutlineIcon className="w-4 h-4 text-[#22d3ee] shrink-0" />
                  <span className="italic">Secure Today. Private Tomorrow.</span>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Auth Forms */}
            <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10">
              {view === 'login' && (
                <div className="space-y-6">
                  <div className="space-y-1">
                    <h1 className="text-2xl sm:text-3xl font-bold text-white">Welcome back</h1>
                    <p className="text-sm text-[#8fa0c4]">
                      Sign in to hide and reveal secrets.
                    </p>
                  </div>

                  <form onSubmit={(e) => void handleLoginSubmit(e)} noValidate className="space-y-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor={loginEmailId}
                        className="inline-flex items-center gap-2 text-xs font-semibold text-[#e8eefc]"
                      >
                        <MailIcon className="w-3.5 h-3.5 text-[#22d3ee]" />
                        <span>Email address</span>
                      </label>
                      <input
                        id={loginEmailId}
                        type="email"
                        autoComplete="email"
                        value={loginEmail}
                        onChange={(e) => {
                          setLoginEmail(e.target.value);
                          setLoginErrors((prev) => ({ ...prev, email: undefined, form: undefined }));
                        }}
                        placeholder="you@example.com"
                        aria-invalid={Boolean(loginErrors.email)}
                        className="w-full rounded-xl border border-[#3867d6]/40 bg-[#081026] px-4 py-2.5 text-sm text-[#e8eefc] placeholder:text-[#63769d] focus:border-[#22d3ee] transition-colors"
                      />
                      {loginErrors.email && (
                        <p role="alert" className="text-xs text-red-400">
                          {loginErrors.email}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor={loginPasswordId}
                        className="inline-flex items-center gap-2 text-xs font-semibold text-[#e8eefc]"
                      >
                        <LockIcon className="w-3.5 h-3.5 text-[#22d3ee]" />
                        <span>Password</span>
                      </label>
                      <div className="relative">
                        <input
                          id={loginPasswordId}
                          type={showLoginPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          value={loginPassword}
                          onChange={(e) => {
                            setLoginPassword(e.target.value);
                            setLoginErrors((prev) => ({
                              ...prev,
                              password: undefined,
                              form: undefined,
                            }));
                          }}
                          placeholder="Enter your password"
                          aria-invalid={Boolean(loginErrors.password)}
                          className="w-full rounded-xl border border-[#3867d6]/40 bg-[#081026] py-2.5 pl-4 pr-11 text-sm text-[#e8eefc] placeholder:text-[#63769d] focus:border-[#22d3ee] transition-colors"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPassword((v) => !v)}
                          aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#8fa0c4] hover:bg-white/10 hover:text-[#e8eefc] transition-colors"
                        >
                          {showLoginPassword ? (
                            <EyeIcon className="w-4 h-4" />
                          ) : (
                            <EyeSlashIcon className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {loginErrors.password && (
                        <p role="alert" className="text-xs text-red-400">
                          {loginErrors.password}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <label
                        htmlFor={rememberId}
                        className="inline-flex items-center gap-2 cursor-pointer select-none text-[#8fa0c4] hover:text-[#e8eefc]"
                      >
                        <input
                          id={rememberId}
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="h-4 w-4 rounded border-[#3867d6]/60 bg-[#081026] accent-[#22d3ee]"
                        />
                        <span>Remember me</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => switchView('forgot')}
                        className="font-medium text-[#22d3ee] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <div aria-live="polite">
                      {loginErrors.form && (
                        <div
                          role="alert"
                          className="space-y-2 rounded-xl border border-red-500/45 bg-red-950/45 px-4 py-3 text-xs text-red-200"
                        >
                          <div className="flex items-start gap-2">
                            <AlertTriangleIcon className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                            <span>{loginErrors.form}</span>
                          </div>
                          {offerDemoSwitch && !isDemoMode && (
                            <button
                              type="button"
                              onClick={() => {
                                enableDemoMode('Firebase Authentication could not be reached.');
                                setLoginErrors({});
                                setOfferDemoSwitch(false);
                              }}
                              className="inline-flex items-center rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors"
                            >
                              Use Demo mode instead
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || googleSubmitting}
                      className="pv-primary-gradient flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-lg transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submitting ? (
                        <>
                          <SpinnerIcon className="w-4 h-4" />
                          <span>Signing in...</span>
                        </>
                      ) : (
                        <span>Sign in</span>
                      )}
                    </button>
                  </form>

                  <div className="flex items-center gap-3">
                    <span className="h-px flex-1 bg-[#3867d6]/30" aria-hidden="true" />
                    <span className="text-xs text-[#8fa0c4]">or</span>
                    <span className="h-px flex-1 bg-[#3867d6]/30" aria-hidden="true" />
                  </div>

                  <button
                    type="button"
                    disabled={submitting || googleSubmitting}
                    onClick={() => void handleGoogleSignIn()}
                    className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#3867d6]/45 bg-[#081026]/80 px-5 py-2.5 text-sm font-semibold text-[#e8eefc] hover:border-[#22d3ee]/65 hover:bg-[#0f1c3f] transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {googleSubmitting ? (
                      <>
                        <SpinnerIcon className="w-4 h-4" />
                        <span>Connecting to Google...</span>
                      </>
                    ) : (
                      <>
                        <GoogleIcon className="w-4 h-4" />
                        <span>Continue with Google</span>
                      </>
                    )}
                  </button>

                  <p className="text-center text-xs text-[#8fa0c4]">
                    New here?{' '}
                    <button
                      type="button"
                      onClick={() => switchView('signup')}
                      className="font-semibold text-[#22d3ee] hover:underline"
                    >
                      Create an account
                    </button>
                  </p>

                  <p className="border-t border-[#3867d6]/20 pt-3 text-center text-[11px] leading-relaxed text-[#8fa0c4]">
                    Your images and messages are processed in your browser and are never uploaded.
                  </p>
                </div>
              )}

              {view === 'signup' && (
                <div className="space-y-5">
                  <div className="space-y-1">
                    <h1 className="text-2xl sm:text-3xl font-bold text-white">Create account</h1>
                    <p className="text-sm text-[#8fa0c4]">
                      Set up your Pixel Vault account in seconds.
                    </p>
                  </div>

                  <form onSubmit={(e) => void handleSignupSubmit(e)} noValidate className="space-y-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor={signupNameId}
                        className="inline-flex items-center gap-2 text-xs font-semibold text-[#e8eefc]"
                      >
                        <UserIcon className="w-3.5 h-3.5 text-[#22d3ee]" />
                        <span>Full name</span>
                      </label>
                      <input
                        id={signupNameId}
                        type="text"
                        autoComplete="name"
                        value={signupName}
                        onChange={(e) => {
                          setSignupName(e.target.value);
                          setSignupErrors((prev) => ({ ...prev, name: undefined, form: undefined }));
                        }}
                        placeholder="Alex Morgan"
                        aria-invalid={Boolean(signupErrors.name)}
                        className="w-full rounded-xl border border-[#3867d6]/40 bg-[#081026] px-4 py-2.5 text-sm text-[#e8eefc] placeholder:text-[#63769d] focus:border-[#22d3ee] transition-colors"
                      />
                      {signupErrors.name && (
                        <p role="alert" className="text-xs text-red-400">
                          {signupErrors.name}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor={signupEmailId}
                        className="inline-flex items-center gap-2 text-xs font-semibold text-[#e8eefc]"
                      >
                        <MailIcon className="w-3.5 h-3.5 text-[#22d3ee]" />
                        <span>Email address</span>
                      </label>
                      <input
                        id={signupEmailId}
                        type="email"
                        autoComplete="email"
                        value={signupEmail}
                        onChange={(e) => {
                          setSignupEmail(e.target.value);
                          setSignupErrors((prev) => ({ ...prev, email: undefined, form: undefined }));
                        }}
                        placeholder="you@example.com"
                        aria-invalid={Boolean(signupErrors.email)}
                        className="w-full rounded-xl border border-[#3867d6]/40 bg-[#081026] px-4 py-2.5 text-sm text-[#e8eefc] placeholder:text-[#63769d] focus:border-[#22d3ee] transition-colors"
                      />
                      {signupErrors.email && (
                        <p role="alert" className="text-xs text-red-400">
                          {signupErrors.email}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor={signupPasswordId}
                        className="inline-flex items-center gap-2 text-xs font-semibold text-[#e8eefc]"
                      >
                        <LockIcon className="w-3.5 h-3.5 text-[#22d3ee]" />
                        <span>Password</span>
                      </label>
                      <div className="relative">
                        <input
                          id={signupPasswordId}
                          type={showSignupPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={signupPassword}
                          onChange={(e) => {
                            setSignupPassword(e.target.value);
                            setSignupErrors((prev) => ({
                              ...prev,
                              password: undefined,
                              form: undefined,
                            }));
                          }}
                          placeholder="At least 8 characters, a letter and a number"
                          aria-invalid={Boolean(signupErrors.password)}
                          className="w-full rounded-xl border border-[#3867d6]/40 bg-[#081026] py-2.5 pl-4 pr-11 text-sm text-[#e8eefc] placeholder:text-[#63769d] focus:border-[#22d3ee] transition-colors"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignupPassword((v) => !v)}
                          aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#8fa0c4] hover:bg-white/10 hover:text-[#e8eefc] transition-colors"
                        >
                          {showSignupPassword ? (
                            <EyeIcon className="w-4 h-4" />
                          ) : (
                            <EyeSlashIcon className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      {signupStrength && (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#8fa0c4]">8+ chars, 1 letter &amp; 1 number</span>
                            <span className={`font-semibold ${signupStrength.textClass}`}>
                              Strength: {signupStrength.label}
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5">
                            {[1, 2, 3, 4].map((step) => (
                              <div
                                key={step}
                                className={`h-1.5 rounded-full transition-colors ${
                                  step <= signupStrength.score
                                    ? signupStrength.barClass
                                    : 'bg-[#1a2952]'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      {signupErrors.password && (
                        <p role="alert" className="text-xs text-red-400">
                          {signupErrors.password}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor={signupConfirmId}
                        className="inline-flex items-center gap-2 text-xs font-semibold text-[#e8eefc]"
                      >
                        <LockIcon className="w-3.5 h-3.5 text-[#22d3ee]" />
                        <span>Confirm password</span>
                      </label>
                      <div className="relative">
                        <input
                          id={signupConfirmId}
                          type={showSignupConfirm ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={signupConfirm}
                          onChange={(e) => {
                            setSignupConfirm(e.target.value);
                            setSignupErrors((prev) => ({
                              ...prev,
                              confirm: undefined,
                              form: undefined,
                            }));
                          }}
                          placeholder="Re-enter your password"
                          aria-invalid={Boolean(signupErrors.confirm)}
                          className="w-full rounded-xl border border-[#3867d6]/40 bg-[#081026] py-2.5 pl-4 pr-11 text-sm text-[#e8eefc] placeholder:text-[#63769d] focus:border-[#22d3ee] transition-colors"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignupConfirm((v) => !v)}
                          aria-label={
                            showSignupConfirm
                              ? 'Hide confirmation password'
                              : 'Show confirmation password'
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#8fa0c4] hover:bg-white/10 hover:text-[#e8eefc] transition-colors"
                        >
                          {showSignupConfirm ? (
                            <EyeIcon className="w-4 h-4" />
                          ) : (
                            <EyeSlashIcon className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {signupErrors.confirm && (
                        <p role="alert" className="text-xs text-red-400">
                          {signupErrors.confirm}
                        </p>
                      )}
                    </div>

                    <div aria-live="polite">
                      {signupErrors.form && (
                        <div
                          role="alert"
                          className="space-y-2 rounded-xl border border-red-500/45 bg-red-950/45 px-4 py-3 text-xs text-red-200"
                        >
                          <div className="flex items-start gap-2">
                            <AlertTriangleIcon className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                            <span>{signupErrors.form}</span>
                          </div>
                          {offerDemoSwitch && !isDemoMode && (
                            <button
                              type="button"
                              onClick={() => {
                                enableDemoMode('Firebase Authentication could not be reached.');
                                setSignupErrors({});
                                setOfferDemoSwitch(false);
                              }}
                              className="inline-flex items-center rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors"
                            >
                              Use Demo mode instead
                            </button>
                          )}
                        </div>
                      )}

                      {signupSuccess && (
                        <div
                          role="status"
                          className="flex items-center gap-2 rounded-xl border border-[#22c55e]/45 bg-[#22c55e]/10 px-4 py-3 text-xs font-semibold text-[#22c55e]"
                        >
                          <CheckCircleIcon className="w-4 h-4 shrink-0" />
                          <span>{signupSuccess}</span>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="pv-primary-gradient flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-lg transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submitting ? (
                        <>
                          <SpinnerIcon className="w-4 h-4" />
                          <span>Creating account...</span>
                        </>
                      ) : (
                        <span>Create account</span>
                      )}
                    </button>
                  </form>

                  <p className="text-center text-xs text-[#8fa0c4]">
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchView('login')}
                      className="font-semibold text-[#22d3ee] hover:underline"
                    >
                      Sign in
                    </button>
                  </p>
                </div>
              )}

              {view === 'forgot' && (
                <div className="space-y-6">
                  <div className="space-y-1">
                    <h1 className="text-2xl sm:text-3xl font-bold text-white">Reset password</h1>
                    <p className="text-sm text-[#8fa0c4]">
                      Enter your email address and we will send a password reset link.
                    </p>
                  </div>

                  <form onSubmit={(e) => void handleForgotSubmit(e)} noValidate className="space-y-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor={forgotEmailId}
                        className="inline-flex items-center gap-2 text-xs font-semibold text-[#e8eefc]"
                      >
                        <MailIcon className="w-3.5 h-3.5 text-[#22d3ee]" />
                        <span>Email address</span>
                      </label>
                      <input
                        id={forgotEmailId}
                        type="email"
                        autoComplete="email"
                        value={forgotEmail}
                        onChange={(e) => {
                          setForgotEmail(e.target.value);
                          setForgotError(null);
                        }}
                        placeholder="you@example.com"
                        aria-invalid={Boolean(forgotError)}
                        className="w-full rounded-xl border border-[#3867d6]/40 bg-[#081026] px-4 py-2.5 text-sm text-[#e8eefc] placeholder:text-[#63769d] focus:border-[#22d3ee] transition-colors"
                      />
                      {forgotError && (
                        <div role="alert" className="space-y-2 pt-1">
                          <p className="text-xs text-red-400">{forgotError}</p>
                          {offerDemoSwitch && !isDemoMode && (
                            <button
                              type="button"
                              onClick={() => {
                                enableDemoMode('Firebase Authentication could not be reached.');
                                setForgotError(null);
                                setOfferDemoSwitch(false);
                              }}
                              className="inline-flex items-center rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors"
                            >
                              Use Demo mode instead
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div aria-live="polite">
                      {forgotSuccess && (
                        <div
                          role="status"
                          className="flex items-start gap-2.5 rounded-xl border border-[#22c55e]/45 bg-[#22c55e]/10 px-4 py-3 text-xs leading-relaxed text-[#22c55e]"
                        >
                          <CheckCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{forgotSuccess}</span>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="pv-primary-gradient flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-lg transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submitting ? (
                        <>
                          <SpinnerIcon className="w-4 h-4" />
                          <span>Sending reset link...</span>
                        </>
                      ) : (
                        <span>Send reset link</span>
                      )}
                    </button>
                  </form>

                  <p className="text-center text-xs text-[#8fa0c4]">
                    <button
                      type="button"
                      onClick={() => switchView('login')}
                      className="font-semibold text-[#22d3ee] hover:underline"
                    >
                      Back to sign in
                    </button>
                  </p>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
