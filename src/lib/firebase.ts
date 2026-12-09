import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let firebaseInitError: string | null = null;

try {
  const hasValidConfig =
    Boolean(firebaseConfig?.apiKey) &&
    Boolean(firebaseConfig?.projectId) &&
    firebaseConfig.projectId !== 'remixed-project-id';

  if (!hasValidConfig) {
    firebaseInitError = 'Firebase configuration is missing or incomplete.';
  } else {
    app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    auth = getAuth(app);
  }
} catch (err) {
  firebaseInitError = err instanceof Error ? err.message : 'Unable to initialize Firebase.';
}

export { app, auth, firebaseInitError };
export const isFirebaseConfigured = Boolean(app && auth && !firebaseInitError);
