import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Student Registration",
  description: "Apply to join EELU Aswan Student Branch technical tracks.",
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
