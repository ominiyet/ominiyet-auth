"use client";

import { useState, useRef, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useUserLocation } from "@/hooks/useUserLocation";
import { useDialCode } from "@/hooks/useDialCode";
import { authService, ApiError, buildVerifyEmailUrl, buildVerifyOtpUrl } from "@/service";
import { buildAuthRouteUrl, ROUTES } from "@/service/navigationService";
import Link from "next/link";
import {
  motion,
  AnimatePresence,
  type Variants,
} from "framer-motion";

type Tab = "phone" | "email";

interface EmailForm {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  showPassword: boolean;
}

interface PhoneForm {
  firstName: string;
  lastName: string;
  phone: string;
}

interface FieldError {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
  phone?: string;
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

const formVariants: Variants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir > 0 ? 40 : -40,
  }),
  center: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] },
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir > 0 ? -40 : 40,
    transition: { duration: 0.22, ease: [0.55, 0, 1, 0.45] },
  }),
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

function validateName(value: string, field: string): string | undefined {
  if (!value.trim()) return `${field} is required`;
  if (value.trim().length < 2) return `${field} must be at least 2 characters`;
}

function validateEmail(email: string): string | undefined {
  if (!email.trim()) return "Email is required";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return "Enter a valid email address";
}

function validatePassword(password: string): string | undefined {
  if (!password) return "Password is required";
  if (password.length < 6) return "Password must be at least 6 characters";
}

function validatePhone(phone: string): string | undefined {
  if (!phone.trim()) return "Phone number is required";
  const digits = phone.replace(/[\s\-().]/g, "");
  if (!/^\d+$/.test(digits)) return "Enter digits only";
  if (digits.length < 4 || digits.length > 15)
    return "Enter a valid phone number";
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

function ChevronDown() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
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
    <motion.div custom={index} variants={fieldVariants} initial="hidden" animate="visible">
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
            className="flex items-center gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <Spinner small /> {loadingLabel}
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

function SignupContent() {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<Tab>("phone");
  const [direction, setDirection] = useState(1);

  const app = searchParams.get("app");
  const returnPath = searchParams.get("returnPath");
  const redirect = { app, returnPath };
  const loginUrl = buildAuthRouteUrl(ROUTES.LOGIN, redirect);

  const [emailForm, setEmailForm] = useState<EmailForm>({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    showPassword: false,
  });

  const [phoneForm, setPhoneForm] = useState<PhoneForm>({
    firstName: "",
    lastName: "",
    phone: "",
  });

  const [errors, setErrors] = useState<FieldError>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { location, loading: locationLoading } = useUserLocation();
  const {
    filteredCodes,
    loading: codesLoading,
    searchQuery,
    setSearchQuery,
    selectedCode,
    setSelectedCode,
  } = useDialCode(location?.iso2);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function handleEmailChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setEmailForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    const newErrors: FieldError = {
      firstName: validateName(emailForm.firstName, "First name"),
      lastName: validateName(emailForm.lastName, "Last name"),
      email: validateEmail(emailForm.email),
      password: validatePassword(emailForm.password),
    };
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) return;

    setIsSubmitting(true);
    setApiError(null);

    authService
      .emailSignup({
        firstName: emailForm.firstName.trim(),
        lastName: emailForm.lastName.trim(),
        email: emailForm.email.trim(),
        password: emailForm.password,
      })
      .then(() => {
        router.push(buildVerifyEmailUrl(emailForm.email.trim(), redirect));
      })
      .catch((err) => {
        if (err instanceof ApiError && err.errors) {
          setErrors(err.errors as FieldError);
        } else {
          setApiError(err instanceof Error ? err.message : "Signup failed. Please try again.");
        }
      })
      .finally(() => setIsSubmitting(false));
  }

  function handlePhoneChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    if (name === "phone") {
      if (/^[\d\s\-().]*$/.test(value)) {
        setPhoneForm((prev) => ({ ...prev, phone: value }));
        setErrors((prev) => ({ ...prev, phone: undefined }));
      }
    } else {
      setPhoneForm((prev) => ({ ...prev, [name]: value }));
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  function handlePhoneSubmit(e: React.FormEvent) {
    e.preventDefault();
    const newErrors: FieldError = {
      firstName: validateName(phoneForm.firstName, "First name"),
      lastName: validateName(phoneForm.lastName, "Last name"),
      phone: validatePhone(phoneForm.phone),
    };
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) return;

    setIsSubmitting(true);
    setApiError(null);

    const dialCode = selectedCode?.code ?? "+94";
    const isoCode = selectedCode?.iso2 ?? "LK";
    const phone = phoneForm.phone.replace(/[\s\-().]/g, "");

    authService
      .phoneSignup({
        firstName: phoneForm.firstName.trim(),
        lastName: phoneForm.lastName.trim(),
        phone,
        dialCode,
        isoCode,
      })
      .then((res) => {
        router.push(buildVerifyOtpUrl({ mode: "register", phone, dialCode, isoCode, redirect, devOtp: res.devOtp }));
      })
      .catch((err) => {
        if (err instanceof ApiError && err.errors) {
          setErrors(err.errors as FieldError);
        } else {
          setApiError(err instanceof Error ? err.message : "Failed to initiate phone signup.");
        }
      })
      .finally(() => setIsSubmitting(false));
  }

  function switchTab(tab: Tab) {
    if (tab === activeTab) return;
    setDirection(tab === "email" ? 1 : -1);
    setActiveTab(tab);
    setErrors({});
    setIsSubmitting(false);
  }

  const isLoading = locationLoading || codesLoading;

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
                Create Account
              </h1>
              <p className="text-sm mt-0.5" style={{ color: "var(--color-subtle)" }}>
                Join Ominiyet Villa for exclusive bookings
              </p>
            </div>
          </motion.div>

          {/* Tab switcher */}
          <motion.div
            className="flex rounded-full p-1 mb-6 relative"
            style={{ background: "var(--color-tab-bg)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25, duration: 0.3 }}
          >
            {(["phone", "email"] as Tab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => switchTab(tab)}
                className="flex-1 py-2 rounded-full text-sm font-medium transition-colors duration-200 cursor-pointer relative z-10"
                style={{
                  color: activeTab === tab ? "#fff" : "var(--color-primary)",
                }}
              >
                {activeTab === tab && (
                  <motion.span
                    layoutId="signup-tab-pill"
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: "var(--color-warning)",
                      boxShadow: "0 1px 4px rgba(0,0,0,0.15)",
                      zIndex: -1,
                    }}
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                {tab === "phone" ? "Phone & OTP" : "Email & Password"}
              </button>
            ))}
          </motion.div>

          <div className="overflow-hidden">
            <AnimatePresence mode="wait" custom={direction}>
              {activeTab === "phone" ? (
                <motion.form
                  key="phone-signup-form"
                  custom={direction}
                  variants={formVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  onSubmit={handlePhoneSubmit}
                  noValidate
                  className="space-y-4"
                >
                  {/* Name fields */}
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text)" }}>
                        First name
                      </label>
                      <input
                        name="firstName"
                        type="text"
                        value={phoneForm.firstName}
                        onChange={handlePhoneChange}
                        placeholder="John"
                        className="w-full rounded-lg px-4 py-2.5 text-sm outline-none transition-all duration-150"
                        style={inputStyle(errors.firstName)}
                        onFocus={(e) => handleFocusStyle(e, errors.firstName)}
                        onBlur={(e) => handleBlurStyle(e, errors.firstName)}
                      />
                      <ErrorMessage id="p-fn-err" message={errors.firstName} />
                    </div>

                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text)" }}>
                        Last name
                      </label>
                      <input
                        name="lastName"
                        type="text"
                        value={phoneForm.lastName}
                        onChange={handlePhoneChange}
                        placeholder="Doe"
                        className="w-full rounded-lg px-4 py-2.5 text-sm outline-none transition-all duration-150"
                        style={inputStyle(errors.lastName)}
                        onFocus={(e) => handleFocusStyle(e, errors.lastName)}
                        onBlur={(e) => handleBlurStyle(e, errors.lastName)}
                      />
                      <ErrorMessage id="p-ln-err" message={errors.lastName} />
                    </div>
                  </div>

                  {/* Phone input with dial code */}
                  <AnimatedField index={1}>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text)" }}>
                      Phone number
                    </label>

                    <div className="flex gap-2">
                      <div className="relative flex-shrink-0" ref={dropdownRef}>
                        <motion.button
                          type="button"
                          onClick={() => setDropdownOpen((v) => !v)}
                          disabled={isLoading}
                          whileTap={{ scale: 0.96 }}
                          className="flex items-center gap-1.5 h-full rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 cursor-pointer disabled:opacity-60"
                          style={{
                            border: `1.5px solid var(--color-border)`,
                            background: "var(--color-surface)",
                            color: "var(--color-text)",
                            minWidth: "90px",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {isLoading ? (
                            <Spinner small />
                          ) : (
                            <>
                              <span className="text-lg leading-none">{selectedCode?.flag}</span>
                              <span className="text-xs font-semibold">{selectedCode?.code}</span>
                            </>
                          )}
                          <motion.span
                            animate={{ rotate: dropdownOpen ? 180 : 0 }}
                            transition={{ duration: 0.2 }}
                          >
                            <ChevronDown />
                          </motion.span>
                        </motion.button>

                        <AnimatePresence>
                          {dropdownOpen && (
                            <motion.div
                              key="dropdown-phone"
                              initial={{ opacity: 0, y: -8, scale: 0.97 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: -8, scale: 0.97 }}
                              transition={{ duration: 0.18, ease: "easeOut" }}
                              className="absolute left-0 top-full mt-1 z-50 rounded-xl shadow-xl overflow-hidden"
                              style={{
                                width: "260px",
                                background: "var(--color-bg)",
                                border: "1.5px solid var(--color-border)",
                                maxHeight: "280px",
                                display: "flex",
                                flexDirection: "column",
                              }}
                            >
                              <div
                                className="flex items-center gap-2 px-3 py-2"
                                style={{ borderBottom: "1px solid var(--color-border)" }}
                              >
                                <span style={{ color: "var(--color-subtle)" }}>
                                  <SearchIcon />
                                </span>
                                <input
                                  type="text"
                                  autoFocus
                                  value={searchQuery}
                                  onChange={(e) => setSearchQuery(e.target.value)}
                                  placeholder="Search country or code…"
                                  className="flex-1 text-sm outline-none bg-transparent"
                                  style={{
                                    color: "var(--color-text)",
                                    fontFamily: "var(--font-sans)",
                                  }}
                                />
                              </div>

                              <div className="overflow-y-auto scrollbar-hide">
                                {filteredCodes.length === 0 ? (
                                  <p className="px-4 py-3 text-sm" style={{ color: "var(--color-subtle)" }}>
                                    No results
                                  </p>
                                ) : (
                                  filteredCodes.map((c, i) => (
                                    <motion.button
                                      key={`${c.iso2}-${c.code}`}
                                      type="button"
                                      initial={{ opacity: 0, x: -6 }}
                                      animate={{ opacity: 1, x: 0 }}
                                      transition={{ delay: i * 0.02, duration: 0.15 }}
                                      onClick={() => {
                                        setSelectedCode(c);
                                        setDropdownOpen(false);
                                        setSearchQuery("");
                                        setErrors((prev) => ({ ...prev, phone: undefined }));
                                      }}
                                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors cursor-pointer"
                                      style={{
                                        color: "var(--color-text)",
                                        background:
                                          selectedCode?.iso2 === c.iso2
                                            ? "var(--color-green-tint-10)"
                                            : "transparent",
                                        fontFamily: "var(--font-sans)",
                                      }}
                                      whileHover={{
                                        background:
                                          selectedCode?.iso2 === c.iso2
                                            ? "var(--color-green-tint-10)"
                                            : "var(--color-surface)",
                                      }}
                                    >
                                      <span className="text-xl leading-none w-6 text-center flex-shrink-0">
                                        {c.flag}
                                      </span>
                                      <span className="flex-1 truncate">{c.name}</span>
                                      <span
                                        className="text-xs font-semibold flex-shrink-0"
                                        style={{ color: "var(--color-subtle)" }}
                                      >
                                        {c.code}
                                      </span>
                                    </motion.button>
                                  ))
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="flex-1">
                        <input
                          type="tel"
                          name="phone"
                          inputMode="numeric"
                          value={phoneForm.phone}
                          onChange={handlePhoneChange}
                          placeholder="712 345 6789"
                          className="w-full rounded-lg px-4 py-2.5 text-sm outline-none transition-all duration-150"
                          style={inputStyle(errors.phone)}
                          onFocus={(e) => handleFocusStyle(e, errors.phone)}
                          onBlur={(e) => handleBlurStyle(e, errors.phone)}
                        />
                      </div>
                    </div>

                    <ErrorMessage id="phone-signup-err" message={errors.phone} />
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
                      disabled={isLoading}
                      label="Continue with Phone"
                      loadingLabel="Sending code..."
                    />
                  </AnimatedField>
                </motion.form>
              ) : (
                <motion.form
                  key="email-signup-form"
                  custom={direction}
                  variants={formVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  onSubmit={handleEmailSubmit}
                  noValidate
                  className="space-y-4"
                >
                  {/* Name fields */}
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text)" }}>
                        First name
                      </label>
                      <input
                        name="firstName"
                        type="text"
                        value={emailForm.firstName}
                        onChange={handleEmailChange}
                        placeholder="John"
                        className="w-full rounded-lg px-4 py-2.5 text-sm outline-none transition-all duration-150"
                        style={inputStyle(errors.firstName)}
                        onFocus={(e) => handleFocusStyle(e, errors.firstName)}
                        onBlur={(e) => handleBlurStyle(e, errors.firstName)}
                      />
                      <ErrorMessage id="e-fn-err" message={errors.firstName} />
                    </div>

                    <div className="flex-1">
                      <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--color-text)" }}>
                        Last name
                      </label>
                      <input
                        name="lastName"
                        type="text"
                        value={emailForm.lastName}
                        onChange={handleEmailChange}
                        placeholder="Doe"
                        className="w-full rounded-lg px-4 py-2.5 text-sm outline-none transition-all duration-150"
                        style={inputStyle(errors.lastName)}
                        onFocus={(e) => handleFocusStyle(e, errors.lastName)}
                        onBlur={(e) => handleBlurStyle(e, errors.lastName)}
                      />
                      <ErrorMessage id="e-ln-err" message={errors.lastName} />
                    </div>
                  </div>

                  {/* Email */}
                  <AnimatedField index={1}>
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
                      placeholder="guest@example.com"
                      className="w-full rounded-lg px-4 py-2.5 text-sm outline-none transition-all duration-150"
                      style={inputStyle(errors.email)}
                      onFocus={(e) => handleFocusStyle(e, errors.email)}
                      onBlur={(e) => handleBlurStyle(e, errors.email)}
                    />
                    <ErrorMessage id="e-email-err" message={errors.email} />
                  </AnimatedField>

                  {/* Password */}
                  <AnimatedField index={2}>
                    <label
                      htmlFor="password"
                      className="block text-sm font-medium mb-1.5"
                      style={{ color: "var(--color-text)" }}
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="password"
                        name="password"
                        type={emailForm.showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={emailForm.password}
                        onChange={handleEmailChange}
                        placeholder="Minimum 6 characters"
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
                    <ErrorMessage id="e-pw-err" message={errors.password} />
                  </AnimatedField>

                  <AnimatedField index={3}>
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
                      label="Create Account"
                      loadingLabel="Creating account..."
                    />
                  </AnimatedField>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          {/* Divider + Sign in link */}
          <motion.div
            className="mt-6 pt-5"
            style={{ borderTop: "1px solid var(--color-border)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.3 }}
          >
            <div className="flex flex-col items-center gap-3">
              <p className="text-sm" style={{ color: "var(--color-subtle)" }}>
                Already have an account?
              </p>
              <Link
                href={loginUrl}
                className="w-full flex items-center justify-center rounded-full py-2.5 text-sm font-semibold transition-opacity hover:opacity-90"
                style={{ background: "var(--color-primary)", color: "#fff" }}
              >
                Sign In
              </Link>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}

export default function SignupPage() {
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
      <SignupContent />
    </Suspense>
  );
}
