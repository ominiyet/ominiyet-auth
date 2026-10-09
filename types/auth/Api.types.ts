// ─── API Wrapper ──────────────────────────────────────────────────────────────

/**
 * Standard API response envelope matching the backend ApiResponse<T> format.
 */
export interface ApiResponse<T = void> {
  success: boolean;
  message: string;
  data: T;
  timestamp?: string;
}

// ─── Auth Request DTOs ────────────────────────────────────────────────────────

export interface EmailSignupRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface PhoneSignupRequest {
  firstName: string;
  lastName: string;
  phone: string;
  dialCode: string;
  isoCode: string; // ISO 3166-1 alpha-2 (e.g. "LK", "US", "GB")
}

export interface EmailLoginRequest {
  email: string;
  password: string;
}

export interface PhoneLoginRequest {
  phone: string;
  dialCode: string;
  isoCode: string;
}

export interface VerifyEmailRequest {
  email: string;
  otp: string;
}

export interface VerifyPhoneOtpRequest {
  phone: string;
  dialCode: string;
  isoCode: string;
  otp: string;
}

export interface ResendOrRequestByEmailRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  code: string;
  password: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

// ─── Auth Response DTOs ───────────────────────────────────────────────────────

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  fullName: string;
  tokenType: string; // "Bearer"
  accessExpiresIn: number; // milliseconds
  refreshExpiresIn: number; // milliseconds
  userId?: string;
  email?: string | null;
  phone?: string | null;
  roles?: string[];
}

export interface OtpSentResponse {
  message: string;
  maskedTarget: string; // e.g. "••••@gmail.com" or "+94****57"
  expiresInSeconds: number;
  devOtp?: string;
}

// ─── Error Response ───────────────────────────────────────────────────────────

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: Record<string, string>;
  timestamp?: string;
}
