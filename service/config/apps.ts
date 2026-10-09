export const APPS = {
  main: process.env.NEXT_PUBLIC_MAIN_URL || "http://localhost:3000",
  admin: process.env.NEXT_PUBLIC_ADMIN_URL || "http://localhost:3002",
  auth: process.env.NEXT_PUBLIC_AUTH_URL || "http://localhost:3001",
} as const;

export const AUTH_URL = process.env.NEXT_PUBLIC_AUTH_URL || "http://localhost:3001";
export const DEFAULT_APP: AppId = "main";
export const DEFAULT_PATH = "/";

export type AppId = keyof typeof APPS;

export function isValidApp(app: string | null | undefined): app is AppId {
  if (!app) return false;
  return app in APPS;
}

export function getAppUrl(app: AppId): string {
  return APPS[app];
}

export function isValidReturnPath(path: string | null | undefined): boolean {
  if (!path) return false;
  if (!path.startsWith("/")) return false;
  if (path.startsWith("//")) return false;
  if (path.includes("://")) return false;
  if (path.includes("\\")) return false;
  if (path.includes("returnPath=")) return false;
  return true;
}

export function buildAppUrl(app: AppId, path?: string): string {
  const baseUrl = getAppUrl(app);
  const safePath = path && isValidReturnPath(path) ? path : DEFAULT_PATH;
  return `${baseUrl}${safePath}`;
}

export function resolveRedirectUrl(app?: string | null, returnPath?: string | null): string {
  const validApp = isValidApp(app) ? app : DEFAULT_APP;
  const validPath = isValidReturnPath(returnPath) ? returnPath! : DEFAULT_PATH;
  return `${getAppUrl(validApp)}${validPath}`;
}
