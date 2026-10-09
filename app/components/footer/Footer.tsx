"use client";

export default function Footer() {
  const currentYear = new Date().getFullYear();
  return (
    <footer className="w-full border-t border-gray-200 bg-gray-50 py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="pt-6 text-center text-sm text-gray-500">
          &copy; {currentYear} Ominiyet Villa. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
