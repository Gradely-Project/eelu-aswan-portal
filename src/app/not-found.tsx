import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { Home, LayoutDashboard, Users, Compass } from "lucide-react";

export const metadata: Metadata = {
  title: "Page Not Found (404)",
  description: "The requested page could not be found on the EELU Aswan Student Branch Portal.",
};

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F8F6F0] dark:bg-[#061321] text-[#061526] dark:text-white flex flex-col items-center justify-center px-5 py-14 relative overflow-hidden">
      {/* Subtle ambient Aswan gold accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-1/4 w-[420px] h-[420px] rounded-full bg-[#FFBB35]/10 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-lg rounded-[24px] border border-[#DFD7C8] dark:border-[#1E3550] bg-white dark:bg-[#0B1C30] p-8 sm:p-10 text-center shadow-xl">
        <Link
          href="/"
          className="inline-flex items-center gap-3 mb-7 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBB35] rounded-xl"
        >
          <div className="w-12 h-12 rounded-xl bg-white p-1.5 border border-[#E2D7C3] shadow-sm flex items-center justify-center">
            <Image
              src="/logo_icon.png"
              alt="EELU Aswan Student Branch"
              width={40}
              height={40}
              className="w-full h-full object-contain"
              priority
            />
          </div>
          <div className="text-left">
            <p className="text-base font-extrabold tracking-tight text-[#061526] dark:text-white leading-tight">
              EELU Aswan
            </p>
            <p className="text-xs font-medium text-[#64748B] dark:text-[#9CB0C9]">
              Student Branch Portal
            </p>
          </div>
        </Link>

        <div className="inline-flex items-center gap-2 rounded-full border border-[#FFBB35]/40 bg-[#FFBB35]/12 px-3.5 py-1 text-xs font-extrabold uppercase tracking-[2px] text-[#9A6300] dark:text-[#FFBB35] mb-4">
          <Compass className="w-3.5 h-3.5" />
          <span>Error 404</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#061526] dark:text-white">
          Page not found
        </h1>

        <p className="mt-3 text-sm sm:text-[15px] text-[#475569] dark:text-[#A3B6CA] leading-relaxed">
          The page you are looking for may have been moved, renamed, or does not exist.
        </p>
        <p
          dir="rtl"
          className="mt-2 text-sm text-[#64748B] dark:text-[#8EA4BC] font-arabic"
        >
          الصفحة التي تبحث عنها غير موجودة أو تم نقل رابطها.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#FFBB35] hover:bg-[#FFD166] text-[#061526] font-bold text-sm transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>

          <Link
            href="/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl border border-[#CBD5E1] dark:border-[#243E5C] hover:border-[#FFBB35] text-[#061526] dark:text-white font-semibold text-sm transition-colors"
          >
            <LayoutDashboard className="w-4 h-4 text-[#C88A1A] dark:text-[#FFBB35]" />
            <span>Open Portal</span>
          </Link>

          <Link
            href="/teams"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl border border-[#CBD5E1] dark:border-[#243E5C] hover:border-[#FFBB35] text-[#061526] dark:text-white font-semibold text-sm transition-colors"
          >
            <Users className="w-4 h-4 text-[#C88A1A] dark:text-[#FFBB35]" />
            <span>Track Teams</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
