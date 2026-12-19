import { environment } from '../../environments/environment';

export const APP_CONFIG = {
  apiBaseUrl: environment.apiBaseUrl,
  googleClientId: environment.googleClientId,
  pilotMode: environment.pilotMode,
  // The "Continue as nish (dev)" shortcut is for local development only; the
  // live site never shows it (and the live API refuses it too).
  devLogin: !environment.production,
} as const;
