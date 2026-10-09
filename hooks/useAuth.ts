"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { authService, ApiError, NavigationTarget, RedirectParams } from "@/service";
import type {
  EmailSignupRequest,
  PhoneSignupRequest,
  EmailLoginRequest,
  PhoneLoginRequest,
  VerifyEmailRequest,
  VerifyPhoneOtpRequest,
  ResendOrRequestByEmailRequest,
  ResetPasswordRequest,
  OtpSentResponse,
  AuthTokenResponse,
} from "@/types/auth/Api.types";

interface AuthState {
  loading: boolean;
  error: string | null;
  fieldErrors: Record<string, string> | null;
}

interface AuthResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string>;
}

export function useAuth() {
  const router = useRouter();
  const [state, setState] = useState<AuthState>({
    loading: false,
    error: null,
    fieldErrors: null,
  });

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null, fieldErrors: null }));
  }, []);

  async function execute<T>(
    fn: () => Promise<T>,
    options?: { navigate?: boolean }
  ): Promise<AuthResult<T>> {
    setState({ loading: true, error: null, fieldErrors: null });
    try {
      const data = await fn();

      if (
        options?.navigate !== false &&
        data &&
        typeof data === "object" &&
        "target" in data
      ) {
        const { target } = data as unknown as { target: NavigationTarget };
        const path = authService.navigateAfterAuth(target);
        if (path) {
          router.push(path);
        }
      }

      setState({ loading: false, error: null, fieldErrors: null });
      return { success: true, data };
    } catch (err) {
      let message = "Something went wrong. Please try again.";
      let fieldErrors: Record<string, string> | undefined;

      if (err instanceof ApiError) {
        message = err.message;
        fieldErrors = err.errors;
      } else if (err instanceof Error) {
        message = err.message;
      }

      setState({ loading: false, error: message, fieldErrors: fieldErrors ?? null });
      return { success: false, error: message, fieldErrors };
    }
  }

  const emailSignup = useCallback(
    (data: EmailSignupRequest) =>
      execute<OtpSentResponse>(() => authService.emailSignup(data), {
        navigate: false,
      }),
    []
  );

  const phoneSignup = useCallback(
    (data: PhoneSignupRequest) =>
      execute<OtpSentResponse>(() => authService.phoneSignup(data), {
        navigate: false,
      }),
    []
  );

  const verifyPhoneSignupOtp = useCallback(
    (data: VerifyPhoneOtpRequest, redirect?: RedirectParams) =>
      execute(() => authService.verifyPhoneSignupOtp(data, redirect)),
    []
  );

  const emailLogin = useCallback(
    (data: EmailLoginRequest, redirect?: RedirectParams) =>
      execute(() => authService.emailLogin(data, redirect)),
    []
  );

  const sendLoginOtp = useCallback(
    (data: PhoneLoginRequest) =>
      execute<OtpSentResponse>(() => authService.sendLoginOtp(data), {
        navigate: false,
      }),
    []
  );

  const verifyLoginOtp = useCallback(
    (data: VerifyPhoneOtpRequest, redirect?: RedirectParams) =>
      execute(() => authService.verifyLoginOtp(data, redirect)),
    []
  );

  const resendLoginOtp = useCallback(
    (data: PhoneLoginRequest) =>
      execute<OtpSentResponse>(() => authService.resendLoginOtp(data), {
        navigate: false,
      }),
    []
  );

  const verifyEmail = useCallback(
    (data: VerifyEmailRequest, redirect?: RedirectParams) =>
      execute(() => authService.verifyEmail(data, redirect)),
    []
  );

  const resendEmailVerification = useCallback(
    (data: ResendOrRequestByEmailRequest) =>
      execute<OtpSentResponse>(
        () => authService.resendEmailVerification(data),
        { navigate: false }
      ),
    []
  );

  const forgotPassword = useCallback(
    (data: ResendOrRequestByEmailRequest) =>
      execute<OtpSentResponse>(() => authService.forgotPassword(data), {
        navigate: false,
      }),
    []
  );

  const resendForgotPassword = useCallback(
    (data: ResendOrRequestByEmailRequest) =>
      execute<OtpSentResponse>(() => authService.resendForgotPassword(data), {
        navigate: false,
      }),
    []
  );

  const resetPassword = useCallback(
    (data: ResetPasswordRequest) =>
      execute<void>(() => authService.resetPassword(data), {
        navigate: false,
      }),
    []
  );

  const logout = useCallback(async () => {
    await authService.logout();
    router.push("/auth/login");
  }, [router]);

  const logoutAll = useCallback(async () => {
    await authService.logoutAll();
    router.push("/auth/login");
  }, [router]);

  return {
    loading: state.loading,
    error: state.error,
    fieldErrors: state.fieldErrors,
    clearError,

    emailSignup,
    phoneSignup,
    verifyPhoneSignupOtp,
    emailLogin,
    sendLoginOtp,
    verifyLoginOtp,
    resendLoginOtp,
    verifyEmail,
    resendEmailVerification,
    forgotPassword,
    resendForgotPassword,
    resetPassword,
    logout,
    logoutAll,
  };
}
