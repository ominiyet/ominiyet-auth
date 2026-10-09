"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";

const navLinks = [
  { href: process.env.NEXT_PUBLIC_MAIN_URL || "http://localhost:3000", label: "Home" },
  { href: (process.env.NEXT_PUBLIC_MAIN_URL || "http://localhost:3000") + "/#villas", label: "Villas" },
  { href: (process.env.NEXT_PUBLIC_MAIN_URL || "http://localhost:3000") + "/#experiences", label: "Experiences" },
];

export default function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 8);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        isScrolled
          ? "border-b border-gray-100 bg-white/95 shadow-[0_2px_24px_rgba(26,26,46,0.08)] backdrop-blur-md"
          : "bg-white"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <motion.div
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          transition={{ type: "spring", stiffness: 400, damping: 20 }}
        >
          <Link
            href={process.env.NEXT_PUBLIC_MAIN_URL || "http://localhost:3000"}
            className="flex items-center gap-2"
          >
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg shadow-sm"
              style={{ background: "var(--color-primary)" }}
            >
              <span className="text-lg font-black tracking-widest text-[#FF6500]">
                O
              </span>
            </div>
            <div className="flex flex-col">
              <span
                className="text-lg font-bold tracking-tight leading-tight"
                style={{ color: "var(--color-primary)", fontFamily: "var(--font-sans)" }}
              >
                OMINIYET
              </span>
              <span
                className="text-[9px] tracking-[0.2em] font-medium uppercase"
                style={{ color: "var(--color-subtle)" }}
              >
                Luxury Villa
              </span>
            </div>
          </Link>
        </motion.div>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link, i) => (
            <motion.div
              key={link.label}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.07, duration: 0.4, ease: "easeOut" }}
            >
              <Link
                href={link.href}
                className="relative px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:text-gray-900 group"
              >
                {link.label}
                <span
                  className="absolute bottom-0 left-3 right-3 h-0.5 scale-x-0 rounded-full transition-transform duration-200 group-hover:scale-x-100"
                  style={{ backgroundColor: "var(--color-warning)" }}
                />
              </Link>
            </motion.div>
          ))}

          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.4 }}
            className="ml-4 flex items-center gap-2.5"
          >
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}>
              <Link
                href="/auth/login"
                className="rounded-full px-4 py-2 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 transition-all hover:ring-gray-300 hover:text-gray-900 hover:bg-gray-50"
              >
                Log In
              </Link>
            </motion.div>

            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
              <Link
                href="/auth/signup"
                className="rounded-full px-5 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:shadow-md hover:opacity-95"
                style={{ backgroundColor: "var(--color-warning)" }}
              >
                Sign Up
              </Link>
            </motion.div>
          </motion.div>
        </nav>

        {/* Mobile buttons + Hamburger */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            href="/auth/login"
            className="text-sm font-medium text-gray-700 hover:text-gray-900"
          >
            Log In
          </Link>
          <Link
            href="/auth/signup"
            className="rounded-lg px-3 py-1.5 text-sm font-semibold text-white"
            style={{ backgroundColor: "var(--color-warning)" }}
          >
            Sign Up
          </Link>

          <motion.button
            onClick={() => setMobileOpen((v) => !v)}
            className="ml-1 flex h-9 w-9 flex-col items-center justify-center gap-1.5 rounded-lg hover:bg-gray-100"
            aria-label="Toggle menu"
            whileTap={{ scale: 0.9 }}
          >
            <motion.span
              className="h-0.5 w-5 rounded-full bg-gray-700 block"
              animate={mobileOpen ? { rotate: 45, y: 8 } : { rotate: 0, y: 0 }}
              transition={{ duration: 0.22 }}
            />
            <motion.span
              className="h-0.5 w-5 rounded-full bg-gray-700 block"
              animate={mobileOpen ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1 }}
              transition={{ duration: 0.15 }}
            />
            <motion.span
              className="h-0.5 w-5 rounded-full bg-gray-700 block"
              animate={mobileOpen ? { rotate: -45, y: -8 } : { rotate: 0, y: 0 }}
              transition={{ duration: 0.22 }}
            />
          </motion.button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      <motion.div
        initial={false}
        animate={mobileOpen ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="overflow-hidden border-t border-gray-100 md:hidden bg-white"
      >
        <nav className="flex flex-col gap-1 px-4 py-3">
          {navLinks.map((link, i) => (
            <motion.div
              key={link.label}
              initial={{ x: -12, opacity: 0 }}
              animate={mobileOpen ? { x: 0, opacity: 1 } : { x: -12, opacity: 0 }}
              transition={{ delay: i * 0.06, duration: 0.25 }}
            >
              <Link
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              >
                {link.label}
              </Link>
            </motion.div>
          ))}
        </nav>
      </motion.div>
    </motion.header>
  );
}
