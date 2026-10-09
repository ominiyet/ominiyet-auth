"use client";

import Link from "next/link";
import { motion } from "framer-motion";

function Particle({
  x,
  y,
  size,
  delay,
  duration,
}: {
  x: number;
  y: number;
  size: number;
  delay: number;
  duration: number;
}) {
  return (
    <motion.div
      className="absolute rounded-full pointer-events-none"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: size,
        height: size,
        backgroundColor: "var(--color-warning)",
        opacity: 0.1,
      }}
      animate={{ y: [0, -24, 0], opacity: [0.07, 0.18, 0.07] }}
      transition={{ duration, delay, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

const PARTICLES = [
  { x: 8, y: 15, size: 10, delay: 0, duration: 4.5 },
  { x: 20, y: 70, size: 6, delay: 0.8, duration: 5.2 },
  { x: 35, y: 30, size: 14, delay: 1.4, duration: 3.8 },
  { x: 55, y: 80, size: 8, delay: 0.3, duration: 6.1 },
  { x: 72, y: 20, size: 12, delay: 1.9, duration: 4.2 },
  { x: 85, y: 60, size: 7, delay: 0.6, duration: 5.7 },
  { x: 92, y: 85, size: 10, delay: 2.1, duration: 3.6 },
  { x: 48, y: 10, size: 5, delay: 1.1, duration: 6.8 },
];

function GlitchDigit({ char, delay }: { char: string; delay: number }) {
  return (
    <motion.span
      className="inline-block font-black leading-none select-none"
      style={{
        fontFamily: "var(--font-sans)",
        fontSize: "clamp(7rem, 20vw, 14rem)",
        color: "var(--color-primary)",
        letterSpacing: "-0.04em",
      }}
      initial={{ opacity: 0, y: 40, scale: 0.85 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{
        color: ["var(--color-primary)", "var(--color-warning)", "var(--color-primary)"],
        transition: { duration: 0.35 },
      }}
    >
      {char}
    </motion.span>
  );
}

export default function NotFound() {
  const mainWebUrl = process.env.NEXT_PUBLIC_MAIN_URL ?? "http://localhost:3000";

  return (
    <div
      className="relative min-h-screen overflow-hidden flex flex-col"
      style={{ backgroundColor: "var(--color-bg)", fontFamily: "var(--font-sans)" }}
    >
      <div className="absolute inset-0 pointer-events-none">
        {PARTICLES.map((p, i) => (
          <Particle key={i} {...p} />
        ))}
      </div>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
        <div className="flex items-end gap-2 mb-2">
          <GlitchDigit char="4" delay={0.05} />

          <motion.div
            className="relative inline-flex items-center justify-center"
            style={{ width: "clamp(7rem, 20vw, 14rem)", height: "clamp(7rem, 20vw, 14rem)" }}
            initial={{ opacity: 0, scale: 0.7, rotate: -15 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ delay: 0.18, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <svg
              viewBox="0 0 160 160"
              className="absolute inset-0 w-full h-full"
              style={{ overflow: "visible" }}
            >
              <motion.circle
                cx="80"
                cy="80"
                r="70"
                fill="none"
                stroke="var(--color-warning)"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray="440"
                strokeDashoffset="440"
                animate={{ strokeDashoffset: 0 }}
                transition={{ delay: 0.5, duration: 1.1, ease: "easeOut" }}
              />
            </svg>

            <motion.span
              className="text-4xl sm:text-5xl lg:text-6xl"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.85, type: "spring", stiffness: 320, damping: 18 }}
            >
              <i className="fa-solid fa-compass" style={{ color: "var(--color-warning)" }} />
            </motion.span>
          </motion.div>

          <GlitchDigit char="4" delay={0.32} />
        </div>

        <motion.div
          className="mb-6 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-widest"
          style={{
            backgroundColor: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            color: "var(--color-subtle)",
          }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.45 }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: "var(--color-danger)" }}
          />
          Page Not Found
        </motion.div>

        <motion.h1
          className="mb-3 text-3xl font-bold sm:text-4xl"
          style={{ color: "var(--color-primary)" }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.5 }}
        >
          Oops! This page doesn&apos;t exist
        </motion.h1>

        <motion.p
          className="mb-10 max-w-md text-base leading-relaxed"
          style={{ color: "var(--color-subtle)" }}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.82, duration: 0.5 }}
        >
          The page you&apos;re looking for may have moved or doesn&apos;t exist.
          Let&apos;s get you back to Ominiyet Villa.
        </motion.p>

        <motion.div
          className="flex flex-col sm:flex-row items-center gap-3"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.94, duration: 0.5 }}
        >
          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-2 px-8 py-3 text-sm font-semibold text-white shadow-md transition-shadow hover:shadow-lg"
              style={{
                backgroundColor: "var(--color-warning)",
                borderRadius: "9999px",
              }}
            >
              <i className="fa-solid fa-arrow-right-to-bracket h-4 w-4" />
              Sign In
            </Link>
          </motion.div>

          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
            <Link
              href={mainWebUrl}
              className="inline-flex items-center gap-2 px-8 py-3 text-sm font-semibold transition-colors hover:bg-gray-50"
              style={{
                border: "1.5px solid var(--color-primary)",
                color: "var(--color-primary)",
                borderRadius: "9999px",
              }}
            >
              <i className="fa-solid fa-house h-4 w-4" />
              Back to Home
            </Link>
          </motion.div>
        </motion.div>
      </main>
    </div>
  );
}
