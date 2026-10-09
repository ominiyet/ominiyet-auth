"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  motion,
  AnimatePresence,
  type Variants,
} from "framer-motion";
import Link from "next/link";
import { authService, ApiError } from "@/service";
import { buildAuthRouteUrl, ROUTES } from "@/service/navigationService";

type Step = "request" | "reset" | "success";

interface ResetForm {
  email: string;
  code: string;
  password: string;
  confirmPassword: string;
  showPassword: boolean;
  showConfirm: boolean;
}

interface FieldError {
  email?: string;
  code?: string;
  password?: string;
  confirmPassword?: string;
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

const stepVariants: Variants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir > 0 ? 48 : -48,
  }),
  center: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir > 0 ? -48 : 48,
    transition: { duration: 0.22, ease: [0.55, 0, 1, 0.45] },
  }),
};

const errorVariants: Variants = {
  hidden: { opacity: 0, y: -4 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.2, ease: "easeOut" } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.15 } },
};

function validateEmail(email: string): string | undefined {
  if (!email.trim()) return "Email is required";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return "Enter a valid email address";
}

function validateCode(code: string): string | undefined {
  if (!code.trim()) return "Verification code is required";
  if (!/^\d{6}$/.test(code.replace(/\s/g, "")))
    return "Enter the 6-digit code from your email";
}

function validatePassword(password: string): string | undefined {
  if (!password) return "Password is required";
  if (password.length < 6) return "Password must be at least 6 characters";
}

function validateConfirm(password: string, confirm: string): string | undefined {
  if (!confirm) return "Please confirm your password";
  if (password !== confirm) return "Passwords do not match";
}

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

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

function KeyIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="w-7 h-7">
      <path d="M21 2l-2 2m-1.5 1.5L14 9a6 6 0 1 0 1 1l6.5-6.5" />
      <circle cx="8" cy="16" r="3" />
    </svg>
  );
}

function ErrorMessage({ id, message }: { id: string; message?: string }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key={id}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          style={{ overflow: "hidden" }}
        >
          <motion.p
            variants={errorVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="mt-1 text-xs"
            style={{ color: "var(--color-danger)" }}
          >
            {message}
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function inputStyle(hasError?: string) {
  return {
    border: `1.5px solid ${hasError ? "var(--color-danger)" : "var(--color-border)"}`,
    background: hasError ? "var(--color-danger-tint-6)" : "var(--color-surface)",
    color: "var(--color-text)",
    fontFamily: "var(--font-sans)",
  };
}

function handleFocusStyle(e: React.FocusEvent<HTMLInputElement>, hasError?: string) {
  e.currentTarget.style.borderColor = hasError ? "var(--color-danger)" : "var(--color-warning)";
  e.currentTarget.style.boxShadow = hasError
    ? "0 0 0 3px var(--color-danger-tint-20)"
    : "0 0 0 3px var(--color-warning-tint-12)";
}

function handleBlurStyle(e: React.FocusEvent<HTMLInputElement>, hasError?: string) {
  e.currentTarget.style.borderColor = hasError ? "var(--color-danger)" : "var(--color-border)";
  e.currentTarget.style.boxShadow = "none";
}

function ForgotPasswordContent() {
  const searchParams = useSearchParams();
  const app = searchParams.get("app");
  const returnPath = searchParams.get("returnPath");
  const redirect = { app, returnPath };
  const loginUrl = buildAuthRouteUrl(ROUTES.LOGIN, redirect);

  const [step, setStep] = useState<Step>("request");
  const [direction, setDirection] = useState(1);
  const [form, setForm] = useState<ResetForm>({
    email: "",
    code: "",
    password: "",
    confirmPassword: "",
    showPassword: false,
    showConfirm: false,
  });

  const [errors, setErrors] = useState<FieldError>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function handleRequestCode(e: React.FormEvent) {
    e.preventDefault();
    const emailErr = validateEmail(form.email);
    setErrors({ email: emailErr });
    if (emailErr) return;

    setIsSubmitting(true);
    setApiError(null);

    authService
      .forgotPassword({ email: form.email.trim() })
      .then(() => {
        setDirection(1);
        setStep("reset");
      })
      .catch((err) => {
        setApiError(err instanceof Error ? err.message : "Failed to send reset code.");
      })
      .finally(() => setIsSubmitting(false));
  }

  function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    const newErrors: FieldError = {
      code: validateCode(form.code),
      password: validatePassword(form.password),
      confirmPassword: validateConfirm(form.password, form.confirmPassword),
    };
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) return;

    setIsSubmitting(true);
    setApiError(null);

    authService
      .resetPassword({
        email: form.email.trim(),
        code: form.code.trim(),
        password: form.password,
      })
      .then(() => {
        setDirection(1);
        setStep("success");
      })
      .catch((err) => {
        if (err instanceof ApiError && err.errors) {
          setErrors(err.errors as FieldError);
        } else {
          setApiError(err instanceof Error ? err.message : "Password reset failed.");
        }
      })
      .finally(() => setIsSubmitting(false));
  }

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
          <AnimatePresence mode="wait" custom={direction}>
            {step === "request" && (
              <motion.div
                key="step-request"
                custom={direction}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
              >
                <div className="flex flex-col items-center gap-2 mb-6">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-1 shadow-sm"
                    style={{ background: "var(--color-warning-tint-12)", color: "var(--color-warning)" }}
                  >
                    <KeyIcon />
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight text-center" style={{ color: "var(--color-primary)" }}>
                    Forgot password?
                  </h1>
                  <p className="text-sm text-center" style={{ color: "var(--color-subtle)" }}>
                    Enter your email to receive a 6-digit verification code.
                  </p>
                </div>

                <form onSubmit={handleRequestCode} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text)" }}>
                      Email address
                    </label>
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="guest@example.com"
                      className="w-full rounded-lg px-4 py-2.5 text-sm outline-none transition-all duration-150"
                      style={inputStyle(errors.email)}
                      onFocus={(e) => handleFocusStyle(e, errors.email)}
                      onBlur={(e) => handleBlurStyle(e, errors.email)}
                    />
                    <ErrorMessage id="req-email-err" message={errors.email} />
                  </div>

                  {apiError && (
                    <p className="text-xs text-center px-3 py-2 rounded-lg" style={{ color: "var(--color-danger)", background: "var(--color-danger-tint-6)" }}>
                      {apiError}
                    </p>
                  )}

                  <motion.button
                    type="submit"
                    disabled={isSubmitting}
                    whileHover={!isSubmitting ? { scale: 1.02 } : {}}
                    whileTap={!isSubmitting ? { scale: 0.97 } : {}}
                    className="w-full flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold mt-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                    style={{ background: "var(--color-warning)", color: "#fff" }}
                  >
                    {isSubmitting ? (
                      <span className="flex items-center gap-2">
                        <Spinner small /> Sending code...
                      </span>
                    ) : (
                      "Send Reset Code"
                    )}
                  </motion.button>
                </form>

                <div className="mt-6 text-center text-xs" style={{ color: "var(--color-subtle)" }}>
                  Remember your password?{" "}
                  <Link
                    href={loginUrl}
                    className="font-medium underline transition-colors"
                    style={{ color: "var(--color-warning)" }}
                  >
                    Back to Sign In
                  </Link>
                </div>
              </motion.div>
            )}

            {step === "reset" && (
              <motion.div
                key="step-reset"
                custom={direction}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
              >
                <div className="flex flex-col items-center gap-2 mb-6">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-1 shadow-sm"
                    style={{ background: "var(--color-warning-tint-12)", color: "var(--color-warning)" }}
                  >
                    <KeyIcon />
                  </div>
                  <h1 className="text-2xl font-bold tracking-tight text-center" style={{ color: "var(--color-primary)" }}>
                    Reset Password
                  </h1>
                  <p className="text-sm text-center" style={{ color: "var(--color-subtle)" }}>
                    Enter the code sent to{" "}
                    <span className="font-semibold" style={{ color: "var(--color-text)" }}>
                      {form.email}
                    </span>
                  </p>
                </div>

                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text)" }}>
                      6-digit verification code
                    </label>
                    <input
                      name="code"
                      type="text"
                      maxLength={6}
                      value={form.code}
                      onChange={handleChange}
                      placeholder="123456"
                      className="w-full rounded-lg px-4 py-2.5 text-sm tracking-widest text-center font-bold outline-none transition-all duration-150"
                      style={inputStyle(errors.code)}
                      onFocus={(e) => handleFocusStyle(e, errors.code)}
                      onBlur={(e) => handleBlurStyle(e, errors.code)}
                    />
                    <ErrorMessage id="rst-code-err" message={errors.code} />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text)" }}>
                      New password
                    </label>
                    <div className="relative">
                      <input
                        name="password"
                        type={form.showPassword ? "text" : "password"}
                        value={form.password}
                        onChange={handleChange}
                        placeholder="Minimum 6 characters"
                        className="w-full rounded-lg px-4 py-2.5 pr-11 text-sm outline-none transition-all duration-150"
                        style={inputStyle(errors.password)}
                        onFocus={(e) => handleFocusStyle(e, errors.password)}
                        onBlur={(e) => handleBlurStyle(e, errors.password)}
                      />
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, showPassword: !p.showPassword }))}
                        className="absolute inset-y-0 right-3 flex items-center cursor-pointer"
                        style={{ color: "var(--color-subtle)" }}
                      >
                        <EyeIcon open={form.showPassword} />
                      </button>
                    </div>
                    <ErrorMessage id="rst-pw-err" message={errors.password} />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text)" }}>
                      Confirm new password
                    </label>
                    <div className="relative">
                      <input
                        name="confirmPassword"
                        type={form.showConfirm ? "text" : "password"}
                        value={form.confirmPassword}
                        onChange={handleChange}
                        placeholder="Confirm your password"
                        className="w-full rounded-lg px-4 py-2.5 pr-11 text-sm outline-none transition-all duration-150"
                        style={inputStyle(errors.confirmPassword)}
                        onFocus={(e) => handleFocusStyle(e, errors.confirmPassword)}
                        onBlur={(e) => handleBlurStyle(e, errors.confirmPassword)}
                      />
                      <button
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, showConfirm: !p.showConfirm }))}
                        className="absolute inset-y-0 right-3 flex items-center cursor-pointer"
                        style={{ color: "var(--color-subtle)" }}
                      >
                        <EyeIcon open={form.showConfirm} />
                      </button>
                    </div>
                    <ErrorMessage id="rst-cpw-err" message={errors.confirmPassword} />
                  </div>

                  {apiError && (
                    <p className="text-xs text-center px-3 py-2 rounded-lg" style={{ color: "var(--color-danger)", background: "var(--color-danger-tint-6)" }}>
                      {apiError}
                    </p>
                  )}

                  <motion.button
                    type="submit"
                    disabled={isSubmitting}
                    whileHover={!isSubmitting ? { scale: 1.02 } : {}}
                    whileTap={!isSubmitting ? { scale: 0.97 } : {}}
                    className="w-full flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold mt-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                    style={{ background: "var(--color-warning)", color: "#fff" }}
                  >
                    {isSubmitting ? (
                      <span className="flex items-center gap-2">
                        <Spinner small /> Resetting...
                      </span>
                    ) : (
                      "Set New Password"
                    )}
                  </motion.button>
                </form>

                <div className="mt-6 text-center text-xs" style={{ color: "var(--color-subtle)" }}>
                  Didn&apos;t get the code?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setDirection(-1);
                      setStep("request");
                    }}
                    className="font-medium underline cursor-pointer"
                    style={{ color: "var(--color-warning)" }}
                  >
                    Send again
                  </button>
                </div>
              </motion.div>
            )}

            {step === "success" && (
              <motion.div
                key="step-success"
                custom={direction}
                variants={stepVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="flex flex-col items-center text-center py-6"
              >
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
                  style={{ background: "var(--color-green-tint-10)", color: "var(--color-info)" }}
                >
                  <CheckIcon />
                </div>
                <h2 className="text-xl font-bold mb-2" style={{ color: "var(--color-primary)" }}>
                  Password Reset!
                </h2>
                <p className="text-sm mb-6 max-w-xs" style={{ color: "var(--color-subtle)" }}>
                  Your password has been successfully updated. You can now sign in with your new credentials.
                </p>
                <Link
                  href={loginUrl}
                  className="w-full flex items-center justify-center rounded-full py-2.5 text-sm font-semibold text-white shadow-sm transition-all"
                  style={{ background: "var(--color-warning)" }}
                >
                  Sign In Now
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}

export default function ForgotPasswordPage() {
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
      <ForgotPasswordContent />
    </Suspense>
  );
}
