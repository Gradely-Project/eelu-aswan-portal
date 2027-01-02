"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Portal runtime error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#F8F6F0] dark:bg-[#061321] text-[#061526] dark:text-white flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md rounded-[22px] border border-[#DFD7C8] dark:border-[#1E3550] bg-white dark:bg-[#0B1C30] p-8 text-center shadow-xl">
        <div className="w-12 h-12 rounded-2xl bg-rose-500/12 border border-rose-500/30 text-rose-500 flex items-center justify-center mx-auto mb-5">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight">Something went wrong</h1>
        <p className="mt-2.5 text-sm text-[#475569] dark:text-[#A3B6CA] leading-relaxed">
          An unexpected error interrupted loading this view. Your data is safe—try refreshing the page.
        </p>
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#FFBB35] hover:bg-[#FFD166] text-[#061526] font-bold text-sm cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Try Again</span>
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl border border-[#CBD5E1] dark:border-[#243E5C] hover:border-[#FFBB35] text-sm font-semibold transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Return Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
