/**
 * Auth Service
 *
 * Orchestrates all authentication flows by combining:
 *   - httpService (API communication)
 *   - cookieService (token persistence)
 *   - navigationService (post-auth routing)
 *
 * All methods return strongly-typed responses and throw ApiError on failure.
 */

import {
  AuthTokenResponse,
  OtpSentResponse,
  EmailSignupRequest,
  PhoneSignupRequest,
  EmailLoginRequest,
  PhoneLoginRequest,
  VerifyEmailRequest,
  VerifyPhoneOtpRequest,
  ResendOrRequestByEmailRequest,
  ResetPasswordRequest,
  RefreshTokenRequest,
} from "@/types/auth/Api.types";
import { httpService } from "./httpService";
import {
  setCookie,
  getCookie,
  clearAuthCookies,
  getRefreshToken,
  COOKIE_KEYS,
} from "./cookieService";
import {
  resolvePostAuthTarget,
  navigateTo,
  type NavigationTarget,
  type RedirectParams,
} from "./navigationService";

// ─── Auth API Path Prefix ─────────────────────────────────────────────────────

const AUTH = "/api/v1/auth";

// ─── Token Persistence ────────────────────────────────────────────────────────

function persistTokens(tokens: AuthTokenResponse): void {
  setCookie(COOKIE_KEYS.ACCESS_TOKEN, tokens.accessToken);
  setCookie(COOKIE_KEYS.REFRESH_TOKEN, tokens.refreshToken);
  
  if (tokens.fullName) {
    setCookie(COOKIE_KEYS.USER_FULL_NAME, tokens.fullName);
  }

  setCookie(
    COOKIE_KEYS.TOKEN_EXPIRY,
    String(Date.now() + tokens.accessExpiresIn)
  );

  if (tokens.email) {
    setCookie(COOKIE_KEYS.USER_EMAIL, tokens.email);
  }
  if (tokens.phone) {
    setCookie(COOKIE_KEYS.USER_PHONE, tokens.phone);
  }
  if (tokens.roles?.length) {
    setCookie(COOKIE_KEYS.USER_ROLES, JSON.stringify(tokens.roles));
  }
}

// ─── Cross-Domain Token Embedding ────────────────────────────────────────────

function isSameDomain(url: string): boolean {
  try {
    if (typeof window === "undefined") return true;
    const targetOrigin = new URL(url).origin;
    return targetOrigin === window.location.origin;
  } catch {
    return true;
  }
}

function buildTokenRedirectUrl(baseUrl: string, tokens: AuthTokenResponse): string {
  try {
    const url = new URL(baseUrl);
    const callbackUrl = new URL("/auth/callback", url.origin);
    callbackUrl.searchParams.set("access_token", tokens.accessToken);
    callbackUrl.searchParams.set("refresh_token", tokens.refreshToken);
    if (tokens.fullName) callbackUrl.searchParams.set("full_name", tokens.fullName);
    if (tokens.email) callbackUrl.searchParams.set("email", tokens.email);
    if (tokens.phone) callbackUrl.searchParams.set("phone", tokens.phone);
    if (tokens.roles?.length) callbackUrl.searchParams.set("roles", JSON.stringify(tokens.roles));
    callbackUrl.searchParams.set("expiry", String(Date.now() + tokens.accessExpiresIn));
    
    const afterPath = url.pathname + url.search;
    if (afterPath && afterPath !== "/") {
      callbackUrl.searchParams.set("redirect", afterPath);
    }
    return callbackUrl.toString();
  } catch {
    return baseUrl;
  }
}

// ─── Post-Auth Handler ────────────────────────────────────────────────────────

function handlePostAuth(tokens: AuthTokenResponse, redirect?: RedirectParams): NavigationTarget {
  persistTokens(tokens);
  const target = resolvePostAuthTarget(redirect);
  if (!isSameDomain(target.url)) {
    return { url: buildTokenRedirectUrl(target.url, tokens), external: true };
  }
  return target;
}

// ─── Auth Service ─────────────────────────────────────────────────────────────

export const authService = {
  // ── Email Signup ──────────────────────────────────────────────────────────

  async emailSignup(data: EmailSignupRequest): Promise<OtpSentResponse> {
    const response = await httpService.post<OtpSentResponse>(
      `${AUTH}/signup/email`,
      data,
      { skipAuth: true }
    );
    return response.data;
  },

  // ── Phone Signup ──────────────────────────────────────────────────────────

  async phoneSignup(data: PhoneSignupRequest): Promise<OtpSentResponse> {
    const response = await httpService.post<OtpSentResponse>(
      `${AUTH}/signup/phone`,
      data,
      { skipAuth: true }
    );
    return response.data;
  },

  async verifyPhoneSignupOtp(
    data: VerifyPhoneOtpRequest,
    redirect?: RedirectParams
  ): Promise<{ tokens: AuthTokenResponse; target: NavigationTarget }> {
    const response = await httpService.post<AuthTokenResponse>(
      `${AUTH}/signup/verify-otp`,
      data,
      { skipAuth: true }
    );
    const target = handlePostAuth(response.data, redirect);
    return { tokens: response.data, target };
  },

  // ── Email Login ───────────────────────────────────────────────────────────

  async emailLogin(
    data: EmailLoginRequest,
    redirect?: RedirectParams
  ): Promise<{ tokens: AuthTokenResponse; target: NavigationTarget }> {
    const response = await httpService.post<AuthTokenResponse>(
      `${AUTH}/login/email`,
      data,
      { skipAuth: true }
    );
    const target = handlePostAuth(response.data, redirect);
    return { tokens: response.data, target };
  },

  // ── Phone Login ───────────────────────────────────────────────────────────

  async sendLoginOtp(data: PhoneLoginRequest): Promise<OtpSentResponse> {
    const response = await httpService.post<OtpSentResponse>(
      `${AUTH}/login/phone`,
      data,
      { skipAuth: true }
    );
    return response.data;
  },

  async verifyLoginOtp(
    data: VerifyPhoneOtpRequest,
    redirect?: RedirectParams
  ): Promise<{ tokens: AuthTokenResponse; target: NavigationTarget }> {
    const response = await httpService.post<AuthTokenResponse>(
      `${AUTH}/login/verify-otp`,
      data,
      { skipAuth: true }
    );
    const target = handlePostAuth(response.data, redirect);
    return { tokens: response.data, target };
  },

  async resendLoginOtp(data: PhoneLoginRequest): Promise<OtpSentResponse> {
    const response = await httpService.post<OtpSentResponse>(
      `${AUTH}/login/phone/resend`,
      data,
      { skipAuth: true }
    );
    return response.data;
  },

  async resendPhoneSignupOtp(data: PhoneLoginRequest): Promise<OtpSentResponse> {
    const response = await httpService.post<OtpSentResponse>(
      `${AUTH}/signup/phone/resend`,
      data,
      { skipAuth: true }
    );
    return response.data;
  },

  // ── Email Verification ────────────────────────────────────────────────────

  async verifyEmail(
    data: VerifyEmailRequest,
    redirect?: RedirectParams
  ): Promise<{ tokens: AuthTokenResponse; target: NavigationTarget }> {
    const response = await httpService.post<AuthTokenResponse>(
      `${AUTH}/verify-email`,
      data,
      { skipAuth: true }
    );
    const target = handlePostAuth(response.data, redirect);
    return { tokens: response.data, target };
  },

  async resendEmailVerification(
    data: ResendOrRequestByEmailRequest
  ): Promise<OtpSentResponse> {
    const response = await httpService.post<OtpSentResponse>(
      `${AUTH}/verify-email/resend`,
      data,
      { skipAuth: true }
    );
    return response.data;
  },

  // ── Forgot / Reset Password ───────────────────────────────────────────────

  async forgotPassword(
    data: ResendOrRequestByEmailRequest
  ): Promise<OtpSentResponse> {
    const response = await httpService.post<OtpSentResponse>(
      `${AUTH}/forgot-password`,
      data,
      { skipAuth: true }
    );
    return response.data;
  },

  async resendForgotPassword(
    data: ResendOrRequestByEmailRequest
  ): Promise<OtpSentResponse> {
    const response = await httpService.post<OtpSentResponse>(
      `${AUTH}/forgot-password/resend`,
      data,
      { skipAuth: true }
    );
    return response.data;
  },

  async resetPassword(data: ResetPasswordRequest): Promise<void> {
    await httpService.post<void>(`${AUTH}/reset-password`, data, {
      skipAuth: true,
    });
  },

  // ── Token Refresh ─────────────────────────────────────────────────────────

  async refreshTokens(): Promise<AuthTokenResponse> {
    const refreshToken = getRefreshToken();
    if (!refreshToken) {
      throw new Error("No refresh token available");
    }

    const body: RefreshTokenRequest = { refreshToken };
    const response = await httpService.post<AuthTokenResponse>(
      `${AUTH}/refresh`,
      body,
      { skipAuth: true, skipRefresh: true }
    );

    persistTokens(response.data);
    return response.data;
  },

  // ── Logout ────────────────────────────────────────────────────────────────

  async logout(): Promise<void> {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      try {
        await httpService.post<void>(
          `${AUTH}/logout`,
          { refreshToken },
          { skipAuth: true, skipRefresh: true }
        );
      } catch {
        // Logout should succeed locally even if server call fails
      }
    }
    clearAuthCookies();
  },

  async logoutAll(): Promise<void> {
    try {
      await httpService.post<void>(`${AUTH}/logout/all`);
    } catch {
      // Clear local state regardless
    }
    clearAuthCookies();
  },

  // ── Utilities ─────────────────────────────────────────────────────────────

  navigateAfterAuth(target: NavigationTarget): string | void {
    return navigateTo(target);
  },

  isTokenExpired(): boolean {
    if (typeof document === "undefined") return true;
    const expiry = getCookie(COOKIE_KEYS.TOKEN_EXPIRY);
    if (!expiry) return true;
    return Date.now() >= parseInt(expiry, 10);
  },
};
