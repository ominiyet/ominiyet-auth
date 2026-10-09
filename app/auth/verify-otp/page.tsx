"use client";

import { useState, useRef, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import Link from "next/link";
import { authService, ApiError } from "@/service";

type Mode = "login" | "register";

interface OTPState {
  digits: string[]; // length 6
  error?: string;
  isSubmitting: boolean;
  isResending: boolean;
  resendCooldown: number;
  otpExpiry: number;
  isVerified: boolean;
}

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 32, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
};

const errorVariants: Variants = {
  hidden: { opacity: 0, y: -4 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.2, ease: "easeOut" } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.15 } },
};

const successVariants: Variants = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
};

const RESEND_COOLDOWN = 60;
const OTP_LENGTH = 6;
const OTP_EXPIRY_SECONDS = 300;

function Spinner({ small }: { small?: boolean }) {
  const size = small ? "w-4 h-4" : "w-5 h-5";
  return (
    <svg className={`${size} animate-spin`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-10 h-10">
      <motion.path
        d="M4 12l5 5 11-11"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: "easeOut", delay: 0.15 }}
      />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-7 h-7">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

function VerifyOtpContent() {
  const searchParams = useSearchParams();
  const phone = searchParams.get("phone") ?? "";
  const dialCode = searchParams.get("dialCode") ?? "+94";
  const isoCode = searchParams.get("iso") ?? "LK";
  const mode = (searchParams.get("mode") as Mode) ?? "login";
  const redirect = {
    app: searchParams.get("app"),
    returnPath: searchParams.get("returnPath"),
  };

  const formattedPhone = `${dialCode} ${phone}`;
  const devOtp = searchParams.get("devOtp");

  const [state, setState] = useState<OTPState>({
    digits: Array(OTP_LENGTH).fill(""),
    error: undefined,
    isSubmitting: false,
    isResending: false,
    resendCooldown: RESEND_COOLDOWN,
    otpExpiry: OTP_EXPIRY_SECONDS,
    isVerified: false,
  });

  const fillDevOtp = useCallback(() => {
    if (!devOtp) return;
    const next = Array(OTP_LENGTH).fill("");
    devOtp.split("").slice(0, OTP_LENGTH).forEach((ch, i) => {
      next[i] = ch;
    });
    setState((prev) => ({ ...prev, digits: next, error: undefined }));
  }, [devOtp]);

  const inputRefs = useRef<(HTMLInputElement | null)[]>(Array(OTP_LENGTH).fill(null));

  useEffect(() => {
    if (state.resendCooldown <= 0) return;
    const timer = setTimeout(
      () => setState((prev) => ({ ...prev, resendCooldown: prev.resendCooldown - 1 })),
      1000
    );
    return () => clearTimeout(timer);
  }, [state.resendCooldown]);

  useEffect(() => {
    if (state.otpExpiry <= 0 || state.isVerified) return;
    const timer = setTimeout(
      () => setState((prev) => ({ ...prev, otpExpiry: prev.otpExpiry - 1 })),
      1000
    );
    return () => clearTimeout(timer);
  }, [state.otpExpiry, state.isVerified]);

  useEffect(() => {
    const t = setTimeout(() => inputRefs.current[0]?.focus(), 400);
    return () => clearTimeout(t);
  }, []);

  const handleDigitChange = useCallback(
    (index: number, value: string) => {
      if (value.length > 1) {
        const pasted = value.replace(/\D/g, "").slice(0, OTP_LENGTH);
        if (!pasted) return;
        const next = Array(OTP_LENGTH).fill("");
        pasted.split("").forEach((ch, i) => {
          next[i] = ch;
        });
        setState((prev) => ({ ...prev, digits: next, error: undefined }));
        const focusIndex = Math.min(pasted.length, OTP_LENGTH - 1);
        setTimeout(() => inputRefs.current[focusIndex]?.focus(), 0);
        return;
      }

      const digit = value.replace(/\D/g, "");
      const next = [...state.digits];
      next[index] = digit;
      setState((prev) => ({ ...prev, digits: next, error: undefined }));

      if (digit && index < OTP_LENGTH - 1) {
        inputRefs.current[index + 1]?.focus();
      }
    },
    [state.digits]
  );

  const handleKeyDown = useCallback(
    (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Backspace" && !state.digits[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    },
    [state.digits]
  );

  const otpCode = state.digits.join("");
  const isComplete = otpCode.length === OTP_LENGTH;

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!isComplete || state.isSubmitting) return;

      setState((prev) => ({ ...prev, isSubmitting: true, error: undefined }));

      try {
        const requestData = { phone, dialCode, isoCode, otp: otpCode };
        const result =
          mode === "register"
            ? await authService.verifyPhoneSignupOtp(requestData, redirect)
            : await authService.verifyLoginOtp(requestData, redirect);

        setState((prev) => ({ ...prev, isSubmitting: false, isVerified: true }));
        setTimeout(() => {
          authService.navigateAfterAuth(result.target);
        }, 1200);
      } catch (err) {
        let msg = "Invalid verification code. Please check and try again.";
        if (err instanceof ApiError) msg = err.message;
        else if (err instanceof Error) msg = err.message;
        setState((prev) => ({ ...prev, isSubmitting: false, error: msg }));
      }
    },
    [isComplete, state.isSubmitting, phone, dialCode, isoCode, otpCode, mode, redirect]
  );

  useEffect(() => {
    if (isComplete && !state.isSubmitting && !state.isVerified) {
      handleSubmit();
    }
  }, [isComplete, state.isSubmitting, state.isVerified, handleSubmit]);

  const handleResend = async () => {
    if (state.resendCooldown > 0 || state.isResending) return;
    setState((prev) => ({ ...prev, isResending: true, error: undefined }));

    try {
      const data = { phone, dialCode, isoCode };
      if (mode === "register") {
        await authService.resendPhoneSignupOtp(data);
      } else {
        await authService.resendLoginOtp(data);
      }

      setState((prev) => ({
        ...prev,
        isResending: false,
        resendCooldown: RESEND_COOLDOWN,
        otpExpiry: OTP_EXPIRY_SECONDS,
        digits: Array(OTP_LENGTH).fill(""),
      }));
      inputRefs.current[0]?.focus();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to resend code.";
      setState((prev) => ({ ...prev, isResending: false, error: msg }));
    }
  };

  const minutes = Math.floor(state.otpExpiry / 60);
  const seconds = state.otpExpiry % 60;
  const timeFormatted = `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-10"
      style={{ background: "var(--dash-body-bg)" }}
    >
      <motion.div
        variants={cardVariants}
        initial="hidden"
        animate="visible"
        className="w-full max-w-md rounded-2xl shadow-xl overflow-hidden"
        style={{ background: "var(--color-bg)" }}
      >
        <motion.div
          className="h-1.5 w-full"
          style={{ background: "var(--color-warning)" }}
          initial={{ scaleX: 0, originX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        />

        <div className="px-8 py-8 sm:px-10">
          <AnimatePresence mode="wait">
            {state.isVerified ? (
              <motion.div
                key="success"
                variants={successVariants}
                initial="hidden"
                animate="visible"
                className="flex flex-col items-center text-center py-6"
              >
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
                  style={{ background: "var(--color-green-tint-10)", color: "var(--color-info)" }}
                >
                  <CheckIcon />
                </div>
                <h2
                  className="text-xl font-bold mb-2"
                  style={{ color: "var(--color-primary)" }}
                >
                  Phone Verified!
                </h2>
                <p className="text-sm" style={{ color: "var(--color-subtle)" }}>
                  Redirecting to your account...
                </p>
              </motion.div>
            ) : (
              <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <div className="flex flex-col items-center gap-2 mb-6">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-1 shadow-sm"
                    style={{ background: "var(--color-warning-tint-12)", color: "var(--color-warning)" }}
                  >
                    <PhoneIcon />
                  </div>
                  <h1
                    className="text-2xl font-bold tracking-tight text-center"
                    style={{ color: "var(--color-primary)" }}
                  >
                    Enter SMS Code
                  </h1>
                  <p className="text-sm text-center" style={{ color: "var(--color-subtle)" }}>
                    We sent a 6-digit code to{" "}
                    <span className="font-semibold" style={{ color: "var(--color-text)" }}>
                      {formattedPhone}
                    </span>
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  {devOtp && (
                    <div
                      className="p-3 rounded-xl text-xs flex items-center justify-between border"
                      style={{
                        borderColor: "rgba(245, 158, 11, 0.4)",
                        background: "rgba(245, 158, 11, 0.08)",
                        color: "var(--color-text)",
                      }}
                    >
                      <div className="flex flex-col text-left">
                        <span className="font-semibold text-amber-500">Dev Mode (SMS Disabled):</span>
                        <span>
                          Code:{" "}
                          <strong className="font-mono text-sm tracking-widest text-amber-500">
                            {devOtp}
                          </strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={fillDevOtp}
                        className="px-2.5 py-1 text-xs font-semibold rounded-lg shadow-sm cursor-pointer transition-all hover:opacity-90"
                        style={{
                          background: "var(--color-warning)",
                          color: "#fff",
                        }}
                      >
                        Auto-fill
                      </button>
                    </div>
                  )}

                  {/* 6 OTP Boxes */}
                  <div className="flex justify-center gap-2.5">
                    {state.digits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          inputRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleDigitChange(idx, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(idx, e)}
                        className="w-11 h-13 text-center text-xl font-bold rounded-xl outline-none transition-all duration-150"
                        style={{
                          border: `1.5px solid ${
                            state.error
                              ? "var(--color-danger)"
                              : digit
                              ? "var(--color-warning)"
                              : "var(--color-border)"
                          }`,
                          background: state.error
                            ? "var(--color-danger-tint-6)"
                            : digit
                            ? "var(--color-surface)"
                            : "var(--color-bg)",
                          color: "var(--color-text)",
                        }}
                        onFocus={(e) => {
                          e.currentTarget.style.borderColor = "var(--color-warning)";
                          e.currentTarget.style.boxShadow =
                            "0 0 0 3px var(--color-warning-tint-12)";
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.borderColor = digit
                            ? "var(--color-warning)"
                            : "var(--color-border)";
                          e.currentTarget.style.boxShadow = "none";
                        }}
                      />
                    ))}
                  </div>

                  <AnimatePresence>
                    {state.error && (
                      <motion.p
                        variants={errorVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        className="text-xs text-center font-medium"
                        style={{ color: "var(--color-danger)" }}
                      >
                        {state.error}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <div className="flex items-center justify-between text-xs pt-1 px-1">
                    <span style={{ color: "var(--color-subtle)" }}>
                      Code expires in:{" "}
                      <span
                        className="font-semibold"
                        style={{
                          color: state.otpExpiry < 60 ? "var(--color-danger)" : "var(--color-text)",
                        }}
                      >
                        {timeFormatted}
                      </span>
                    </span>

                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={state.resendCooldown > 0 || state.isResending}
                      className="font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      style={{ color: "var(--color-warning)" }}
                    >
                      {state.isResending ? (
                        <span className="flex items-center gap-1">
                          <Spinner small /> Resending...
                        </span>
                      ) : state.resendCooldown > 0 ? (
                        `Resend code (${state.resendCooldown}s)`
                      ) : (
                        "Resend code"
                      )}
                    </button>
                  </div>

                  <motion.button
                    type="submit"
                    disabled={!isComplete || state.isSubmitting}
                    whileHover={isComplete && !state.isSubmitting ? { scale: 1.02 } : {}}
                    whileTap={isComplete && !state.isSubmitting ? { scale: 0.97 } : {}}
                    className="w-full flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ background: "var(--color-warning)", color: "#fff" }}
                  >
                    {state.isSubmitting ? (
                      <span className="flex items-center gap-2">
                        <Spinner small /> Verifying...
                      </span>
                    ) : (
                      "Verify Phone"
                    )}
                  </motion.button>
                </form>

                <div className="mt-6 text-center text-xs" style={{ color: "var(--color-subtle)" }}>
                  Entered wrong phone number?{" "}
                  <Link
                    href={mode === "register" ? "/auth/signup" : "/auth/login"}
                    className="font-medium underline transition-colors"
                    style={{ color: "var(--color-warning)" }}
                  >
                    Change phone number
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen flex items-center justify-center"
          style={{ background: "var(--dash-body-bg)" }}
        >
          <Spinner />
        </div>
      }
    >
      <VerifyOtpContent />
    </Suspense>
  );
}
