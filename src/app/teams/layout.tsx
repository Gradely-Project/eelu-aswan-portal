import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Track Teams",
  description: "Meet the Heads, Vice Heads, and Core Teams leading each technical track at EELU Aswan Student Branch.",
};

export default function TeamsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
