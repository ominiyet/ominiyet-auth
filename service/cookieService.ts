const RAW_COOKIE_DOMAIN = process.env.NEXT_PUBLIC_COOKIE_DOMAIN?.trim() ?? "";
const COOKIE_DOMAIN = normalizeCookieDomain(RAW_COOKIE_DOMAIN);
const COOKIE_SECURE = process.env.NEXT_PUBLIC_COOKIE_SECURE === "true";
const COOKIE_MAX_AGE_DAYS = parseInt(
  process.env.NEXT_PUBLIC_COOKIE_MAX_AGE_DAYS ?? "30",
  10
);

function normalizeCookieDomain(domain: string): string {
  const normalized = domain.replace(/^\./, "").toLowerCase();
  if (
    !normalized ||
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "::1"
  ) {
    return "";
  }
  return normalized;
}

export const COOKIE_KEYS = {
  ACCESS_TOKEN:  "ominiyet_access_token",
  REFRESH_TOKEN: "ominiyet_refresh_token",
  USER_EMAIL:    "ominiyet_user_email",
  USER_PHONE:    "ominiyet_user_phone",
  USER_ROLES:    "ominiyet_user_roles",
  USER_FULL_NAME:"ominiyet_full_name",
  TOKEN_EXPIRY:  "ominiyet_token_expiry",
} as const;

export interface CookieOptions {
  maxAgeDays?: number;
  path?: string;
  secure?: boolean;
  sameSite?: "strict" | "lax" | "none";
  domain?: string;
}

function buildCookieString(
  name: string,
  value: string,
  options: CookieOptions = {}
): string {
  const {
    maxAgeDays = COOKIE_MAX_AGE_DAYS,
    path = "/",
    secure = COOKIE_SECURE,
    sameSite = "lax",
    domain = COOKIE_DOMAIN,
  } = options;

  const maxAgeSeconds = maxAgeDays * 24 * 60 * 60;
  let cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}`;
  cookie += `; Max-Age=${maxAgeSeconds}`;
  cookie += `; Path=${path}`;
  cookie += `; SameSite=${sameSite}`;
  if (secure || sameSite === "none") cookie += "; Secure";
  if (domain) cookie += `; Domain=${domain}`;
  return cookie;
}

export function setCookie(name: string, value: string, options?: CookieOptions): void {
  if (typeof document === "undefined") return;
  document.cookie = buildCookieString(name, value, options);
}

export function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const encoded = encodeURIComponent(name);
  for (const cookie of document.cookie.split(";")) {
    const trimmed = cookie.trim();
    if (trimmed.startsWith(`${encoded}=`)) {
      return decodeURIComponent(trimmed.substring(encoded.length + 1));
    }
  }
  return null;
}

export function removeCookie(name: string, path = "/"): void {
  if (typeof document === "undefined") return;
  const expiredCookie = `${encodeURIComponent(name)}=; Max-Age=0; Path=${path}; SameSite=lax`;
  document.cookie = expiredCookie;
  if (COOKIE_DOMAIN) {
    document.cookie = `${expiredCookie}; Domain=${COOKIE_DOMAIN}`;
  }
}

export function hasCookie(name: string): boolean {
  return getCookie(name) !== null;
}

export function getAccessToken(): string | null {
  return getCookie(COOKIE_KEYS.ACCESS_TOKEN);
}

export function setAccessToken(token: string): void {
  setCookie(COOKIE_KEYS.ACCESS_TOKEN, token);
}

export function getRefreshToken(): string | null {
  return getCookie(COOKIE_KEYS.REFRESH_TOKEN);
}

export function setRefreshToken(token: string): void {
  setCookie(COOKIE_KEYS.REFRESH_TOKEN, token);
}

export function getAuthHeader(): string {
  const token = getAccessToken();
  return token ? `Bearer ${token}` : "";
}

export function getUserFullName(): string | null {
  return getCookie(COOKIE_KEYS.USER_FULL_NAME);
}

export function setUserFullName(name: string): void {
  setCookie(COOKIE_KEYS.USER_FULL_NAME, name);
}

export function isAuthenticated(): boolean {
  return hasCookie(COOKIE_KEYS.ACCESS_TOKEN);
}

export function clearAuthCookies(): void {
  Object.values(COOKIE_KEYS).forEach((key) => removeCookie(key));
}
