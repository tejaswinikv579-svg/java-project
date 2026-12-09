import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { auth, isFirebaseConfigured } from '../lib/firebase';

export interface AuthUser {
  uid: string;
  displayName: string;
  firstName: string;
  email: string;
  isDemo: boolean;
}

export interface AuthErrorResult {
  message: string;
  offerDemoFallback?: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  authReady: boolean;
  isDemoMode: boolean;
  demoReason: string | null;
  holdAuthEntrance: boolean;
  enableDemoMode: (reason?: string) => void;
  signInWithEmail: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  signUpWithEmail: (
    fullName: string,
    email: string,
    password: string,
    onSuccessBeforeEnter: () => Promise<void>
  ) => Promise<void>;
  signInWithGoogle: (rememberMe: boolean) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const DEMO_STORAGE_KEY = 'pv_demo_user_v1';

const AuthContext = createContext<AuthContextValue | null>(null);

export function extractFirstName(displayName?: string | null, email?: string | null): string {
  const trimmed = displayName?.trim();
  if (trimmed) {
    return trimmed.split(/\s+/)[0];
  }
  if (email && email.includes('@')) {
    const prefix = email.split('@')[0].trim();
    if (prefix) {
      return prefix.charAt(0).toUpperCase() + prefix.slice(1);
    }
  }
  return 'there';
}

function mapFirebaseUser(fbUser: User): AuthUser {
  const displayName =
    fbUser.displayName?.trim() ||
    (fbUser.email ? fbUser.email.split('@')[0] : 'Pixel Vault User');
  const email = fbUser.email || '';
  return {
    uid: fbUser.uid,
    displayName,
    firstName: extractFirstName(displayName, email),
    email,
    isDemo: false,
  };
}

function readDemoUser(): AuthUser | null {
  try {
    const raw =
      sessionStorage.getItem(DEMO_STORAGE_KEY) || localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { uid?: string; displayName?: string; email?: string };
    if (!parsed || typeof parsed.email !== 'string' || typeof parsed.displayName !== 'string') {
      return null;
    }
    return {
      uid: parsed.uid || 'demo-user',
      displayName: parsed.displayName,
      firstName: extractFirstName(parsed.displayName, parsed.email),
      email: parsed.email,
      isDemo: true,
    };
  } catch {
    return null;
  }
}

function writeDemoUser(user: AuthUser, rememberMe: boolean): void {
  const safePayload = JSON.stringify({
    uid: user.uid,
    displayName: user.displayName,
    email: user.email,
  });
  try {
    localStorage.removeItem(DEMO_STORAGE_KEY);
    sessionStorage.removeItem(DEMO_STORAGE_KEY);
    if (rememberMe) {
      localStorage.setItem(DEMO_STORAGE_KEY, safePayload);
    } else {
      sessionStorage.setItem(DEMO_STORAGE_KEY, safePayload);
    }
  } catch {
    // Ignore storage access errors
  }
}

function clearDemoUser(): void {
  try {
    localStorage.removeItem(DEMO_STORAGE_KEY);
    sessionStorage.removeItem(DEMO_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export class AuthOperationError extends Error {
  offerDemoFallback: boolean;
  constructor(message: string, offerDemoFallback = false) {
    super(message);
    this.name = 'AuthOperationError';
    this.offerDemoFallback = offerDemoFallback;
  }
}

function getFirebaseErrorCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    return String((err as { code: unknown }).code);
  }
  return '';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(!isFirebaseConfigured);
  const [demoReason, setDemoReason] = useState<string | null>(
    !isFirebaseConfigured ? 'Firebase Authentication is not configured.' : null
  );
  const [holdAuthEntrance, setHoldAuthEntrance] = useState(false);
  const holdRef = useRef(false);
  const isDemoModeRef = useRef(isDemoMode);
  isDemoModeRef.current = isDemoMode;

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      const savedDemo = readDemoUser();
      setUser(savedDemo);
      setIsDemoMode(true);
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(
      auth,
      (fbUser) => {
        if (holdRef.current) {
          setAuthReady(true);
          return;
        }
        if (fbUser) {
          setUser(mapFirebaseUser(fbUser));
          setIsDemoMode(false);
        } else {
          const savedDemo = readDemoUser();
          if (savedDemo && isDemoModeRef.current) {
            setUser(savedDemo);
          } else {
            setUser(null);
          }
        }
        setAuthReady(true);
      },
      () => {
        setIsDemoMode(true);
        setDemoReason('Could not connect to Firebase Authentication.');
        setUser(readDemoUser());
        setAuthReady(true);
      }
    );

    return unsubscribe;
  }, []);

  const enableDemoMode = useCallback((reason?: string) => {
    setIsDemoMode(true);
    setDemoReason(reason || 'Using local demo authentication.');
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string, rememberMe: boolean) => {
      const cleanEmail = email.trim();

      if (isDemoMode || !auth) {
        const displayName = extractFirstName(undefined, cleanEmail);
        const demoUser: AuthUser = {
          uid: `demo-${cleanEmail.toLowerCase()}`,
          displayName,
          firstName: extractFirstName(displayName, cleanEmail),
          email: cleanEmail,
          isDemo: true,
        };
        writeDemoUser(demoUser, rememberMe);
        setUser(demoUser);
        return;
      }

      try {
        await setPersistence(
          auth,
          rememberMe ? browserLocalPersistence : browserSessionPersistence
        );
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        setUser(mapFirebaseUser(cred.user));
      } catch (err) {
        const code = getFirebaseErrorCode(err);
        if (
          code === 'auth/invalid-credential' ||
          code === 'auth/wrong-password' ||
          code === 'auth/user-not-found' ||
          code === 'auth/invalid-email'
        ) {
          throw new AuthOperationError('Incorrect email or password.');
        }
        if (code === 'auth/too-many-requests') {
          throw new AuthOperationError(
            'Too many sign-in attempts. Please wait a few minutes and try again.'
          );
        }
        if (code === 'auth/network-request-failed') {
          throw new AuthOperationError(
            'Network error while connecting to Firebase. Check your connection or try Demo mode.',
            true
          );
        }
        if (
          code === 'auth/operation-not-allowed' ||
          code === 'auth/configuration-not-found'
        ) {
          throw new AuthOperationError(
            'Email/Password sign-in is not enabled in Firebase Authentication yet. Enable it in Firebase Console or switch to Demo mode.',
            true
          );
        }
        throw new AuthOperationError('Unable to sign in right now. Please try again.', true);
      }
    },
    [isDemoMode]
  );

  const signUpWithEmail = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      onSuccessBeforeEnter: () => Promise<void>
    ) => {
      const cleanName = fullName.trim();
      const cleanEmail = email.trim();

      if (isDemoMode || !auth) {
        holdRef.current = true;
        setHoldAuthEntrance(true);
        try {
          await onSuccessBeforeEnter();
          const demoUser: AuthUser = {
            uid: `demo-${Date.now()}`,
            displayName: cleanName,
            firstName: extractFirstName(cleanName, cleanEmail),
            email: cleanEmail,
            isDemo: true,
          };
          writeDemoUser(demoUser, true);
          setUser(demoUser);
        } finally {
          holdRef.current = false;
          setHoldAuthEntrance(false);
        }
        return;
      }

      holdRef.current = true;
      setHoldAuthEntrance(true);
      try {
        await setPersistence(auth, browserLocalPersistence);
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName });
        await onSuccessBeforeEnter();
        setUser({
          uid: cred.user.uid,
          displayName: cleanName,
          firstName: extractFirstName(cleanName, cleanEmail),
          email: cred.user.email || cleanEmail,
          isDemo: false,
        });
      } catch (err) {
        const code = getFirebaseErrorCode(err);
        if (code === 'auth/email-already-in-use') {
          throw new AuthOperationError('An account with this email already exists.');
        }
        if (code === 'auth/weak-password') {
          throw new AuthOperationError(
            'Password is too weak. Use at least 8 characters with a letter and a number.'
          );
        }
        if (code === 'auth/invalid-email') {
          throw new AuthOperationError('Please enter a valid email address.');
        }
        if (code === 'auth/too-many-requests') {
          throw new AuthOperationError(
            'Too many attempts. Please wait a few minutes and try again.'
          );
        }
        if (code === 'auth/network-request-failed') {
          throw new AuthOperationError(
            'Network error while connecting to Firebase. Check your connection or try Demo mode.',
            true
          );
        }
        if (
          code === 'auth/operation-not-allowed' ||
          code === 'auth/configuration-not-found'
        ) {
          throw new AuthOperationError(
            'Email/Password sign-up is not enabled in Firebase Authentication yet. Enable it in Firebase Console or switch to Demo mode.',
            true
          );
        }
        throw new AuthOperationError('Unable to create account right now. Please try again.', true);
      } finally {
        holdRef.current = false;
        setHoldAuthEntrance(false);
      }
    },
    [isDemoMode]
  );

  const signInWithGoogle = useCallback(
    async (rememberMe: boolean) => {
      if (isDemoMode || !auth) {
        const demoUser: AuthUser = {
          uid: 'demo-google-user',
          displayName: 'Demo User',
          firstName: 'Demo',
          email: 'demo@pixelvault.local',
          isDemo: true,
        };
        writeDemoUser(demoUser, rememberMe);
        setUser(demoUser);
        return;
      }

      try {
        await setPersistence(
          auth,
          rememberMe ? browserLocalPersistence : browserSessionPersistence
        );
        const provider = new GoogleAuthProvider();
        const cred = await signInWithPopup(auth, provider);
        setUser(mapFirebaseUser(cred.user));
      } catch (err) {
        const code = getFirebaseErrorCode(err);
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          throw new AuthOperationError('Google sign-in was cancelled.');
        }
        if (code === 'auth/popup-blocked') {
          throw new AuthOperationError(
            'Sign-in popup was blocked by your browser. Please allow popups and try again.'
          );
        }
        if (code === 'auth/unauthorized-domain') {
          throw new AuthOperationError(
            'This domain is not yet authorised in Firebase Authentication. Add it under Authorised domains in Firebase Console, or switch to Demo mode.',
            true
          );
        }
        if (
          code === 'auth/operation-not-allowed' ||
          code === 'auth/configuration-not-found'
        ) {
          throw new AuthOperationError(
            'Google sign-in is not enabled in Firebase Authentication yet. Enable Google provider in Firebase Console or switch to Demo mode.',
            true
          );
        }
        if (code === 'auth/too-many-requests') {
          throw new AuthOperationError(
            'Too many attempts. Please wait a few minutes and try again.'
          );
        }
        if (code === 'auth/network-request-failed') {
          throw new AuthOperationError(
            'Network error while connecting to Google sign-in. Check your connection or try Demo mode.',
            true
          );
        }
        throw new AuthOperationError('Google sign-in failed. Please try again.', true);
      }
    },
    [isDemoMode]
  );

  const sendPasswordReset = useCallback(
    async (email: string) => {
      const cleanEmail = email.trim();
      if (isDemoMode || !auth) {
        return;
      }

      try {
        await sendPasswordResetEmail(auth, cleanEmail);
      } catch (err) {
        const code = getFirebaseErrorCode(err);
        // Never leak whether an email exists
        if (code === 'auth/user-not-found') {
          return;
        }
        if (code === 'auth/invalid-email') {
          throw new AuthOperationError('Please enter a valid email address.');
        }
        if (code === 'auth/too-many-requests') {
          throw new AuthOperationError(
            'Too many reset requests. Please wait a few minutes and try again.'
          );
        }
        if (code === 'auth/network-request-failed') {
          throw new AuthOperationError(
            'Network error while sending reset email. Please check your connection.'
          );
        }
        if (
          code === 'auth/operation-not-allowed' ||
          code === 'auth/configuration-not-found'
        ) {
          throw new AuthOperationError(
            'Email/Password authentication is not enabled in Firebase Console yet.',
            true
          );
        }
        throw new AuthOperationError('Unable to send reset email right now. Please try again.');
      }
    },
    [isDemoMode]
  );

  const logout = useCallback(async () => {
    clearDemoUser();
    if (auth && !isDemoMode) {
      try {
        await signOut(auth);
      } catch {
        // Proceed with local sign-out state cleanup even if network drops
      }
    }
    setUser(null);
  }, [isDemoMode]);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isDemoMode,
        demoReason,
        holdAuthEntrance,
        enableDemoMode,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        sendPasswordReset,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
