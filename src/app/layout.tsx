import type { Metadata } from "next";
import "./globals.css";
import InstallPwaPrompt from "@/components/InstallPwaPrompt";

export const metadata: Metadata = {
  metadataBase: new URL("https://eelu-aswan-portal-alpha.vercel.app"),
  title: {
    default: "EELU Aswan Student Branch | Official Academy Portal",
    template: "%s | EELU Aswan Student Branch",
  },
  description:
    "Official educational platform for EELU Aswan Student Branch — technical tracks, session hubs, assignments, live QR attendance, weighted leaderboards, and verified certificates.",
  keywords: [
    "EELU Aswan",
    "EELU Student Branch",
    "Aswan University Tracks",
    "AI Track",
    "Web Development",
    "Cybersecurity",
    "Student Academy Portal",
  ],
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "EELU Academy",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://eelu-aswan-portal-alpha.vercel.app",
    siteName: "EELU Aswan Student Branch",
    title: "EELU Aswan Student Branch — Official Academy & Tracks Portal",
    description:
      "Build real technical skills across AI, Web Development, Cybersecurity, Programming, and Digital Marketing at EELU Aswan Student Branch.",
    images: [
      {
        url: "/redesign/hero-aswan.webp",
        width: 1600,
        height: 800,
        alt: "EELU Aswan Student Branch — Official Academy Portal",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EELU Aswan Student Branch — Official Academy Portal",
    description:
      "Technical tracks, live QR attendance, assignments, leaderboards, and verified certificates at EELU Aswan Student Branch.",
    images: ["/redesign/hero-aswan.webp"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" dir="ltr" className="dark" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#061321" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&family=Inter:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700&family=Outfit:wght@400;500;600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;0,800;0,900;1,400;1,500;1,600&display=swap"
          rel="stylesheet"
        />
        {/* Instant Theme Detection Script: prevents any flash of inverted/wrong theme on reload or navigation */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var theme = localStorage.getItem('theme');
                if (theme === 'light') {
                  document.documentElement.classList.remove('dark');
                  document.documentElement.classList.add('light-mode');
                } else {
                  document.documentElement.classList.add('dark');
                  document.documentElement.classList.remove('light-mode');
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="antialiased min-h-screen flex flex-col font-sans transition-colors duration-150">
        {children}
        <InstallPwaPrompt />
      </body>
    </html>
  );
}
