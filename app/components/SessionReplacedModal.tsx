"use client";

import { useEffect, useState } from "react";
import { clearAuthCookies } from "@/service/cookieService";

/**
 * Modal that appears when the user's session is displaced
 * by a login on another device.
 *
 * Listens for the custom "session-replaced" event dispatched by the
 * httpService when the API returns 409 SESSION_REPLACED.
 */
export default function SessionReplacedModal() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function handleSessionReplaced() {
      setVisible(true);
    }

    window.addEventListener("session-replaced", handleSessionReplaced);
    return () =>
      window.removeEventListener("session-replaced", handleSessionReplaced);
  }, []);

  if (!visible) return null;

  function handleDismiss() {
    clearAuthCookies();
    window.location.href = "/auth/login";
  }

  return (
    <div
      id="session-replaced-overlay"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(0, 0, 0, 0.6)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        animation: "sessionFadeIn 0.25s ease-out",
      }}
    >
      <div
        id="session-replaced-modal"
        style={{
          background: "#fff",
          borderRadius: "16px",
          padding: "32px 28px 24px",
          maxWidth: "380px",
          width: "90%",
          textAlign: "center",
          boxShadow:
            "0 24px 48px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(0, 0, 0, 0.05)",
          animation: "sessionSlideUp 0.3s ease-out",
        }}
      >
        {/* Icon */}
        <div
          style={{
            width: "64px",
            height: "64px",
            margin: "0 auto 20px",
            borderRadius: "50%",
            background: "linear-gradient(135deg, #fee2e2, #fecaca)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <circle cx="12" cy="16" r="1" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        </div>

        {/* Title */}
        <h2
          style={{
            margin: "0 0 10px",
            fontSize: "18px",
            fontWeight: 700,
            color: "#111827",
            lineHeight: 1.3,
          }}
        >
          Your account is active on another device
        </h2>

        {/* Body */}
        <p
          style={{
            margin: "0 0 24px",
            fontSize: "14px",
            color: "#6b7280",
            lineHeight: 1.5,
          }}
        >
          You&apos;ve been signed out because your account was signed in on
          another device. Only one active session is allowed at a time.
        </p>

        {/* CTA */}
        <button
          id="session-replaced-dismiss"
          onClick={handleDismiss}
          style={{
            width: "100%",
            padding: "12px 24px",
            fontSize: "15px",
            fontWeight: 600,
            color: "#fff",
            background: "linear-gradient(135deg, #FF6500, #e05900)",
            border: "none",
            borderRadius: "10px",
            cursor: "pointer",
            transition: "transform 0.15s, box-shadow 0.15s",
            boxShadow: "0 4px 12px rgba(255, 101, 0, 0.3)",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateY(-1px)";
            e.currentTarget.style.boxShadow =
              "0 6px 16px rgba(255, 101, 0, 0.4)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow =
              "0 4px 12px rgba(255, 101, 0, 0.3)";
          }}
        >
          OK — Sign In Again
        </button>
      </div>

      <style>{`
        @keyframes sessionFadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes sessionSlideUp {
          from { opacity: 0; transform: translateY(24px) scale(0.96); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>
  );
}
