import type { Metadata } from "next";
import "./globals.css";
import Header from "@/app/components/header/Header";
import Footer from "@/app/components/footer/Footer";
import SessionReplacedModal from "@/app/components/SessionReplacedModal";

export const metadata: Metadata = {
  title: {
    default: "Ominiyet Villa | Authentication",
    template: "%s | Ominiyet Villa",
  },
  description: "Secure authentication for Ominiyet Villa luxury experience.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css"
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
        />
      </head>
      <body className="flex min-h-screen flex-col bg-white text-gray-900 antialiased">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <SessionReplacedModal />
      </body>
    </html>
  );
}
