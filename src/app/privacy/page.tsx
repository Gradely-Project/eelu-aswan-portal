import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { ShieldCheck, ArrowLeft, Lock, Database, Users, Award, Mail } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How EELU Aswan Student Branch Portal collects, protects, and uses student and staff academic records.",
};

export default function PrivacyPolicyPage() {
  const currentYear = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-[#F8F6F0] dark:bg-[#061321] text-[#061526] dark:text-[#F5F7FA] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 h-[76px] border-b border-[#E2D7C3] dark:border-white/10 bg-white/95 dark:bg-[#061321]/95 backdrop-blur-md">
        <div className="mx-auto max-w-5xl h-full px-5 sm:px-8 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-white p-1 border border-[#E2D7C3] shadow-sm flex items-center justify-center shrink-0">
              <Image
                src="/logo_icon.png"
                alt="EELU Aswan Student Branch"
                width={34}
                height={34}
                className="w-full h-full object-contain"
                priority
              />
            </div>
            <div>
              <p className="text-base font-extrabold tracking-tight text-[#061526] dark:text-white leading-tight">
                EELU Aswan
              </p>
              <p className="text-[11px] font-medium text-[#64748B] dark:text-[#9CB0C9]">
                Student Branch Portal
              </p>
            </div>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-[#CBD5E1] dark:border-[#243E5C] hover:border-[#FFBB35] text-sm font-semibold text-[#061526] dark:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      {/* Hero Band */}
      <section className="dark-preserve bg-[#061321] border-b border-white/10 py-10 sm:py-12">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[2px] text-[#FFBB35] mb-3">
            <ShieldCheck className="w-4 h-4" />
            <span>Student Data Protection</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Privacy <span className="text-[#FFBB35]">Policy</span>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#CBD5E1] max-w-2xl leading-relaxed">
            EELU Aswan Student Branch is committed to safeguarding student, instructor, and leadership personal information across our academic portal.
          </p>
          <p className="mt-2 text-xs font-medium text-[#94A3B8]">
            Effective Academic Season 2026–2027 · Last updated {currentYear}
          </p>
        </div>
      </section>

      {/* Policy Sections */}
      <main className="flex-1 mx-auto w-full max-w-4xl px-5 sm:px-8 py-10 sm:py-12 space-y-6">
        <article className="rounded-2xl border border-[#DFD7C8] dark:border-[#1E3550] bg-white dark:bg-[#0B1C30] p-6 sm:p-7 space-y-3">
          <div className="flex items-center gap-2.5 text-[#9A6300] dark:text-[#FFBB35]">
            <Database className="w-5 h-5" />
            <h2 className="text-lg font-bold text-[#061526] dark:text-white">
              1. Information We Collect
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#475569] dark:text-[#B8C7D9]">
            When you apply to join or use the EELU Aswan Student Branch Portal, we collect only the academic and contact details necessary to run branch tracks and verify student identity:
          </p>
          <ul className="list-disc pl-5 text-sm space-y-1.5 text-[#475569] dark:text-[#B8C7D9]">
            <li>Full name, University ID, Faculty/College, and Academic Year.</li>
            <li>Official university email address (<code>@eelu.edu.eg</code>), personal login email, and phone/WhatsApp number for branch coordination.</li>
            <li>Track enrollments, session attendance check-ins, assignment submission links, instructor grades, bonus points, and issued certificates.</li>
            <li>Optional public profile portraits and LinkedIn links for leadership board and track team members who consent to public display.</li>
          </ul>
        </article>

        <article className="rounded-2xl border border-[#DFD7C8] dark:border-[#1E3550] bg-white dark:bg-[#0B1C30] p-6 sm:p-7 space-y-3">
          <div className="flex items-center gap-2.5 text-[#9A6300] dark:text-[#FFBB35]">
            <Users className="w-5 h-5" />
            <h2 className="text-lg font-bold text-[#061526] dark:text-white">
              2. How We Use &amp; Protect Your Data (Role-Based Access)
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#475569] dark:text-[#B8C7D9]">
            Your data is used strictly for academic operations—track admission review, lecture attendance tracking, task grading, leaderboard rankings, and issuing verifiable completion certificates. We never sell or share student information with third-party advertisers.
          </p>
          <ul className="list-disc pl-5 text-sm space-y-1.5 text-[#475569] dark:text-[#B8C7D9]">
            <li><strong>Peer Privacy:</strong> Students cannot view other students&apos; phone numbers, email addresses, University IDs, or private assignment submissions.</li>
            <li><strong>Track Scoping:</strong> Track Heads and Instructors can only view records belonging to their assigned technical track.</li>
            <li><strong>Administrative Governance:</strong> Account approvals, suspensions, and platform configuration changes are restricted to authorized Branch Administrators.</li>
          </ul>
        </article>

        <article className="rounded-2xl border border-[#DFD7C8] dark:border-[#1E3550] bg-white dark:bg-[#0B1C30] p-6 sm:p-7 space-y-3">
          <div className="flex items-center gap-2.5 text-[#9A6300] dark:text-[#FFBB35]">
            <Award className="w-5 h-5" />
            <h2 className="text-lg font-bold text-[#061526] dark:text-white">
              3. Public Certificate Verification
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#475569] dark:text-[#B8C7D9]">
            When an accredited certificate is verified using its unique verification code on <code>/verify</code>, only credential validation metadata (recipient name, track title, academic season, issue date, and verification status) is displayed. Private contact details, phone numbers, emails, and internal grades are never exposed publicly.
          </p>
        </article>

        <article className="rounded-2xl border border-[#DFD7C8] dark:border-[#1E3550] bg-white dark:bg-[#0B1C30] p-6 sm:p-7 space-y-3">
          <div className="flex items-center gap-2.5 text-[#9A6300] dark:text-[#FFBB35]">
            <Lock className="w-5 h-5" />
            <h2 className="text-lg font-bold text-[#061526] dark:text-white">
              4. Security, Cookies &amp; Password Protection
            </h2>
          </div>
          <ul className="list-disc pl-5 text-sm space-y-1.5 text-[#475569] dark:text-[#B8C7D9]">
            <li>All passwords are stored exclusively as salted cryptographic hashes (never in plain text).</li>
            <li>Authenticated sessions use signed <code>HttpOnly</code>, <code>SameSite</code> security cookies—never accessible to client-side scripts.</li>
            <li>All traffic is encrypted over HTTPS (HSTS) with strict Content Security Policy (CSP) and CSRF origin protections.</li>
          </ul>
        </article>

        <article className="rounded-2xl border border-[#DFD7C8] dark:border-[#1E3550] bg-white dark:bg-[#0B1C30] p-6 sm:p-7 space-y-3">
          <div className="flex items-center gap-2.5 text-[#9A6300] dark:text-[#FFBB35]">
            <Mail className="w-5 h-5" />
            <h2 className="text-lg font-bold text-[#061526] dark:text-white">
              5. Data Requests &amp; Contact
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[#475569] dark:text-[#B8C7D9]">
            If you need to correct your academic profile, update your phone number, or request removal of your account data after completing a branch season, please contact the EELU Aswan Student Branch Supervisor via the portal or email{" "}
            <a
              href="mailto:amhmooudsaber@eelu.edu.eg"
              className="font-semibold text-[#9A6300] dark:text-[#FFBB35] hover:underline"
            >
              amhmooudsaber@eelu.edu.eg
            </a>
            .
          </p>
        </article>
      </main>

      <footer className="mt-auto border-t border-[#D6C8AF] dark:border-white/10 bg-[#F1ECE1] dark:bg-[#051222] text-sm text-[#475569] dark:text-[#9CB0C9]">
        <div className="mx-auto max-w-5xl px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© {currentYear} EELU Aswan Student Branch</p>
          <div className="flex items-center gap-5">
            <Link href="/" className="hover:text-[#9A6300] dark:hover:text-[#FFBB35] font-medium">
              Home
            </Link>
            <Link href="/teams" className="hover:text-[#9A6300] dark:hover:text-[#FFBB35] font-medium">
              Track Teams
            </Link>
            <Link href="/verify" className="hover:text-[#9A6300] dark:hover:text-[#FFBB35] font-medium">
              Verify Certificate
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
