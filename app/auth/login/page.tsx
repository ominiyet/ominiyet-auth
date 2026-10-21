"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { authService, ApiError } from "@/service";
import { buildAuthRouteUrl, ROUTES, type RedirectParams } from "@/service/navigationService";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import Link from "next/link";

interface EmailForm {
  email: string;
  password: string;
  showPassword: boolean;
}

interface FieldError {
  email?: string;
  password?: string;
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

const fieldVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.07, duration: 0.3, ease: "easeOut" },
  }),
};

const errorVariants: Variants = {
  hidden: { opacity: 0, y: -4 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: 0.15 },
  },
};

function validateEmail(email: string): string | undefined {
  if (!email.trim()) return "Email is required";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return "Enter a valid email address";
}

function validatePassword(password: string): string | undefined {
  if (!password) return "Password is required";
  if (password.length < 6) return "Password must be at least 6 characters";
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

function AnimatedField({ index, children }: { index: number; children: React.ReactNode }) {
  return (
    <motion.div
      custom={index}
      variants={fieldVariants}
      initial="hidden"
      animate="visible"
    >
      {children}
    </motion.div>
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

function SubmitButton({
  isSubmitting,
  disabled,
  label,
  loadingLabel,
}: {
  isSubmitting: boolean;
  disabled?: boolean;
  label: string;
  loadingLabel: string;
}) {
  return (
    <motion.button
      type="submit"
      disabled={isSubmitting || disabled}
      whileHover={!isSubmitting && !disabled ? { scale: 1.02 } : {}}
      whileTap={!isSubmitting && !disabled ? { scale: 0.97 } : {}}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
      className="w-full flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold mt-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
      style={{ background: "var(--color-warning)", color: "#fff" }}
    >
      <AnimatePresence mode="wait">
        {isSubmitting ? (
          <motion.span
            key="loading"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="flex items-center gap-2"
          >
            <Spinner small />
            {loadingLabel}
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

function LoginContent() {
  const searchParams = useSearchParams();
  const app = searchParams.get("app");
  const returnPath = searchParams.get("returnPath");
  const redirect: RedirectParams = { app, returnPath };

  const [emailForm, setEmailForm] = useState<EmailForm>({
    email: "",
    password: "",
    showPassword: false,
  });

  const [errors, setErrors] = useState<FieldError>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const forgotPasswordUrl = buildAuthRouteUrl(ROUTES.FORGOT_PASSWORD, redirect);

  function handleEmailChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setEmailForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    const newErrors: FieldError = {
      email: validateEmail(emailForm.email),
      password: validatePassword(emailForm.password),
    };
    setErrors(newErrors);
    if (newErrors.email || newErrors.password) return;

    setIsSubmitting(true);
    setApiError(null);

    authService
      .emailLogin({ email: emailForm.email.trim(), password: emailForm.password }, redirect)
      .then(({ target }) => {
        authService.navigateAfterAuth(target);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.errors) {
          setErrors(err.errors as FieldError);
        } else {
          const message = err instanceof Error ? err.message : "Sign in failed. Please check your credentials.";
          setApiError(message);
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
        {/* Accent top bar */}
        <motion.div
          className="h-1.5 w-full"
          style={{ background: "var(--color-warning)" }}
          initial={{ scaleX: 0, originX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        />

        <div className="px-8 py-8 sm:px-10">
          {/* Brand header */}
          <motion.div
            className="flex flex-col items-center gap-2 mb-8"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15, ease: "easeOut" }}
          >
            <div
              className="flex h-11 w-11 items-center justify-center rounded-xl shadow-sm mb-1"
              style={{ background: "var(--color-primary)" }}
            >
              <span className="text-2xl font-black text-[#FF6500]">O</span>
            </div>
            <div className="text-center">
              <h1
                className="text-2xl font-bold tracking-tight"
                style={{ color: "var(--color-primary)", fontFamily: "var(--font-sans)" }}
              >
                Ominiyet Villa
              </h1>
              <p className="text-sm mt-0.5" style={{ color: "var(--color-subtle)" }}>
                Sign in to your account
              </p>
            </div>
          </motion.div>

          {/* Email & Password Form */}
          <form
            onSubmit={handleEmailSubmit}
            noValidate
            className="space-y-4"
          >
            {/* Email */}
            <AnimatedField index={0}>
              <label
                htmlFor="email"
                className="block text-sm font-medium mb-1.5"
                style={{ color: "var(--color-text)" }}
              >
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={emailForm.email}
                onChange={handleEmailChange}
                placeholder="host@ominiyet.com"
                className="w-full rounded-lg px-4 py-2.5 text-sm outline-none transition-all duration-150"
                style={inputStyle(errors.email)}
                onFocus={(e) => handleFocusStyle(e, errors.email)}
                onBlur={(e) => handleBlurStyle(e, errors.email)}
              />
              <ErrorMessage id="email-err" message={errors.email} />
            </AnimatedField>

            {/* Password */}
            <AnimatedField index={1}>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium"
                  style={{ color: "var(--color-text)" }}
                >
                  Password
                </label>
                <Link
                  href={forgotPasswordUrl}
                  className="text-xs font-medium transition-colors"
                  style={{ color: "var(--color-warning)" }}
                  onMouseOver={(e) => (e.currentTarget.style.color = "var(--color-warning-hover)")}
                  onMouseOut={(e) => (e.currentTarget.style.color = "var(--color-warning)")}
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={emailForm.showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={emailForm.password}
                  onChange={handleEmailChange}
                  placeholder="••••••••"
                  className="w-full rounded-lg px-4 py-2.5 pr-11 text-sm outline-none transition-all duration-150"
                  style={inputStyle(errors.password)}
                  onFocus={(e) => handleFocusStyle(e, errors.password)}
                  onBlur={(e) => handleBlurStyle(e, errors.password)}
                />
                <motion.button
                  type="button"
                  onClick={() =>
                    setEmailForm((prev) => ({
                      ...prev,
                      showPassword: !prev.showPassword,
                    }))
                  }
                  whileTap={{ scale: 0.85 }}
                  className="absolute inset-y-0 right-3 flex items-center transition-colors cursor-pointer"
                  style={{ color: "var(--color-subtle)" }}
                  aria-label={emailForm.showPassword ? "Hide password" : "Show password"}
                >
                  <EyeIcon open={emailForm.showPassword} />
                </motion.button>
              </div>
              <ErrorMessage id="pw-err" message={errors.password} />
            </AnimatedField>

            <AnimatedField index={2}>
              {apiError && (
                <p
                  className="text-xs text-center mb-2 px-3 py-2 rounded-lg"
                  style={{ color: "var(--color-danger)", background: "var(--color-danger-tint-6)" }}
                >
                  {apiError}
                </p>
              )}
              <SubmitButton
                isSubmitting={isSubmitting}
                label="Sign In"
                loadingLabel="Signing in..."
              />
            </AnimatedField>
          </form>
        </div>
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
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
      <LoginContent />
    </Suspense>
  );
}
