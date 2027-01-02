import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to the EELU Aswan Student Branch Portal.",
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
