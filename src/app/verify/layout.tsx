import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Certificate Verification",
  description: "Verify the authenticity of accredited EELU Aswan Student Branch certificates.",
};

export default function VerifyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
