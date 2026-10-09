import {
  AUTH_URL,
  resolveRedirectUrl,
  isValidApp,
  isValidReturnPath,
} from "./config/apps";

export interface NavigationTarget {
  url: string;
  external: boolean;
}

export interface RedirectParams {
  app?: string | null;
  returnPath?: string | null;
}

export interface RedirectToLoginOptions {
  app: string;
  returnPath?: string;
  replace?: boolean;
}

export const ROUTES = {
  LOGIN: "/auth/login",
  SIGNUP: "/auth/signup",
  FORGOT_PASSWORD: "/auth/forgot-password",
  VERIFY_EMAIL: "/auth/verify-email",
  VERIFY_OTP: "/auth/verify-otp",
} as const;

export function buildAuthRouteUrl(
  route: string,
  redirect?: RedirectParams
): string {
  const params = new URLSearchParams();
  appendRedirectParams(params, redirect);
  const query = params.toString();
  return query ? `${route}?${query}` : route;
}

export function resolvePostAuthTarget(params?: RedirectParams): NavigationTarget {
  const url = resolveRedirectUrl(params?.app, params?.returnPath);
  return { url, external: true };
}

export function buildLoginUrl(options: { app: string; returnPath?: string }): string {
  const params = new URLSearchParams();
  params.set("app", options.app);
  if (options.returnPath && isValidReturnPath(options.returnPath)) {
    params.set("returnPath", options.returnPath);
  }
  const baseUrl = AUTH_URL.endsWith("/") ? AUTH_URL.slice(0, -1) : AUTH_URL;
  return `${baseUrl}${ROUTES.LOGIN}?${params.toString()}`;
}

export function buildVerifyEmailUrl(email: string, redirect?: RedirectParams): string {
  const params = new URLSearchParams();
  params.set("email", email);
  appendRedirectParams(params, redirect);
  return `${ROUTES.VERIFY_EMAIL}?${params.toString()}`;
}

export function buildVerifyOtpUrl(options: {
  mode: "login" | "register";
  phone: string;
  dialCode: string;
  isoCode?: string;
  redirect?: RedirectParams;
  devOtp?: string;
}): string {
  const params = new URLSearchParams();
  params.set("mode", options.mode);
  params.set("phone", options.phone);
  params.set("dialCode", options.dialCode);
  if (options.isoCode) params.set("iso", options.isoCode);
  if (options.devOtp) params.set("devOtp", options.devOtp);
  appendRedirectParams(params, options.redirect);
  return `${ROUTES.VERIFY_OTP}?${params.toString()}`;
}

export function navigateTo(target: NavigationTarget): string | void {
  if (target.external) {
    if (typeof window !== "undefined") {
      window.location.href = target.url;
    }
    return;
  }
  return target.url;
}

export function redirectToLogin(options: RedirectToLoginOptions): void {
  if (typeof window === "undefined") return;

  let returnPath = options.returnPath;
  if (!returnPath) {
    const currentPath = window.location.pathname + window.location.search;
    const isAuthPage = window.location.pathname.startsWith("/auth/");
    returnPath = isAuthPage ? "/" : currentPath;
  }

  const url = buildLoginUrl({ app: options.app, returnPath });

  if (options.replace) {
    window.location.replace(url);
  } else {
    window.location.href = url;
  }
}

function appendRedirectParams(params: URLSearchParams, redirect?: RedirectParams): void {
  if (!redirect) return;
  if (redirect.app && isValidApp(redirect.app)) {
    params.set("app", redirect.app);
  }
  if (redirect.returnPath && isValidReturnPath(redirect.returnPath)) {
    params.set("returnPath", redirect.returnPath);
  }
}
