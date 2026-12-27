"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Award, CheckCircle2, Search, ShieldAlert, ArrowLeft, Calendar, Clock } from "lucide-react";

interface VerifiedCert {
  certificateNo: string;
  studentName: string;
  trackName: string;
  certificateType: string;
  ribbonText: string;
  academicYear: string | null;
  issueDate: string;
  grade: string;
  trainingHours: number | null;
  skills: string[];
}

function VerifyContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") || "";

  const [codeInput, setCodeInput] = useState(initialCode);
  const [loading, setLoading] = useState(Boolean(initialCode));
  const [cert, setCert] = useState<VerifiedCert | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runVerification = async (code: string) => {
    const trimmed = code.trim();
    if (!trimmed) {
      setError("Please enter a Certificate ID.");
      setCert(null);
      return;
    }
    setLoading(true);
    setError(null);
    setCert(null);
    try {
      const res = await fetch(`/api/certificates/verify?code=${encodeURIComponent(trimmed)}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data.valid && data.certificate) {
        setCert(data.certificate);
      } else {
        setError(data.error || "Certificate could not be verified.");
      }
    } catch {
      setError("Network error while verifying certificate.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCode) {
      runVerification(initialCode);
    }
  }, [initialCode]);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: "#061321",
        color: "#F3F6FA",
        fontFamily: "'Outfit', system-ui, sans-serif",
      }}
    >
      <header className="w-full border-b border-white/10 bg-[#07182B]">
        <div className="max-w-4xl mx-auto px-5 py-4 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white p-1 flex items-center justify-center shrink-0">
              <Image
                src="/logo_icon.png"
                alt="EELU Aswan Logo"
                width={32}
                height={32}
                className="object-contain"
              />
            </div>
            <div>
              <div className="font-extrabold text-sm tracking-wide text-white leading-tight">
                EELU Aswan
              </div>
              <div className="text-[11px] text-[#FFBE38] font-medium">
                Certificate Verification Registry
              </div>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Portal</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-5 py-10 sm:py-14 space-y-6">
        <div className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[1.8px] text-[#FFBE38]">
            <Award className="w-4 h-4" />
            <span>Official Credential Verification</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Verify an EELU Aswan Certificate
          </h1>
          <p className="text-sm text-slate-400 max-w-xl mx-auto">
            Enter the unique Certificate ID printed on the certificate or scan its QR code to confirm authenticity.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runVerification(codeInput);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="e.g. EELU-ASW-WEB-2026-849201"
              className="w-full h-11 rounded-xl bg-[#0D2137] border border-white/15 pl-10 pr-4 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FFBE38]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="h-11 px-6 rounded-xl bg-[#FFBE38] hover:bg-[#ffd068] text-[#061321] font-bold text-sm transition-colors cursor-pointer disabled:opacity-50"
          >
            {loading ? "Verifying..." : "Verify ID"}
          </button>
        </form>

        {error && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-bold text-sm text-rose-300">Certificate Not Found</h2>
              <p className="text-xs text-rose-200/80 mt-1">{error}</p>
            </div>
          </div>
        )}

        {cert && (
          <div className="rounded-2xl border border-emerald-500/30 bg-[#0B1E33] p-6 sm:p-8 space-y-5 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Verified Official Certificate</span>
              </div>
              <span className="text-xs font-mono text-slate-400">{cert.certificateNo}</span>
            </div>

            <div className="space-y-1">
              <p className="text-xs uppercase tracking-widest text-[#FFBE38] font-bold">
                Certificate {cert.ribbonText}
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                {cert.studentName}
              </h2>
              <p className="text-base font-semibold text-slate-300">{cert.trackName}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="rounded-xl bg-[#071525] border border-white/10 p-3.5">
                <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                  Issue Date
                </span>
                <span className="text-sm font-bold text-white inline-flex items-center gap-1.5 mt-1">
                  <Calendar className="w-3.5 h-3.5 text-[#FFBE38]" />
                  {cert.issueDate}
                </span>
              </div>

              {cert.academicYear && (
                <div className="rounded-xl bg-[#071525] border border-white/10 p-3.5">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                    Academic Year
                  </span>
                  <span className="text-sm font-bold text-white block mt-1">
                    {cert.academicYear}
                  </span>
                </div>
              )}

              {cert.trainingHours && (
                <div className="rounded-xl bg-[#071525] border border-white/10 p-3.5">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                    Training Hours
                  </span>
                  <span className="text-sm font-bold text-white inline-flex items-center gap-1.5 mt-1">
                    <Clock className="w-3.5 h-3.5 text-[#FFBE38]" />
                    {cert.trainingHours} Hours
                  </span>
                </div>
              )}
            </div>

            {cert.skills.length > 0 && (
              <div className="pt-1">
                <span className="text-[11px] uppercase tracking-wider text-slate-400 block mb-2">
                  Skills Covered
                </span>
                <div className="flex flex-wrap gap-2">
                  {cert.skills.map((sk) => (
                    <span
                      key={sk}
                      className="px-3 py-1 rounded-full text-xs font-semibold bg-[#122B47] border border-[#FFBE38]/30 text-slate-100"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <p className="text-xs text-slate-400 pt-2 border-t border-white/10">
              Issued by EELU Aswan Student Branch · Egyptian E-Learning University.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

export default function VerifyCertificatePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#061321]" />}>
      <VerifyContent />
    </Suspense>
  );
}
