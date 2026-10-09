// ─── Auth Service ─────────────────────────────────────────────────────────────
export { authService } from "./authService";

// ─── HTTP Service ─────────────────────────────────────────────────────────────
export { httpService, ApiError } from "./httpService";
export type { HttpOptions } from "./httpService";

// ─── Cookie Service ───────────────────────────────────────────────────────────
export {
  setCookie,
  getCookie,
  removeCookie,
  hasCookie,
  clearAuthCookies,
  isAuthenticated,
  getAccessToken,
  getRefreshToken,
  COOKIE_KEYS,
} from "./cookieService";
export type { CookieOptions } from "./cookieService";

// ─── App Configuration ────────────────────────────────────────────────────────
export {
  APPS,
  AUTH_URL,
  DEFAULT_APP,
  DEFAULT_PATH,
  isValidApp,
  getAppUrl,
  buildAppUrl,
  isValidReturnPath,
  resolveRedirectUrl,
} from "./config/apps";
export type { AppId } from "./config/apps";

// ─── Navigation Service ──────────────────────────────────────────────────────
export {
  ROUTES,
  resolvePostAuthTarget,
  navigateTo,
  redirectToLogin,
  buildLoginUrl,
  buildVerifyEmailUrl,
  buildVerifyOtpUrl,
} from "./navigationService";
export type { NavigationTarget, RedirectParams, RedirectToLoginOptions } from "./navigationService";

// ─── External Services ────────────────────────────────────────────────────────
export { fetchDialCodes, searchDialCodes } from "./dialCodeService";
export { getUserLocation } from "./locationService";
