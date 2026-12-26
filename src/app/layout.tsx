import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { AppChromeProvider } from "@/components/chrome/AppChromeProvider";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const SITE_TITLE = "GH1 → GH2 — The Rhino 9 Grasshopper 2 Companion";
const SITE_DESCRIPTION =
  "An interactive companion for experienced Grasshopper 1 users moving to Grasshopper 2 in Rhino 9: scroll-driven 3D concepts, a live GH2 sandbox, a GH1→GH2 Rosetta Stone, and Hopper, an AI tutor grounded in 2,031 official docs.";

// Absolute base for OpenGraph URLs: explicit override → Vercel production domain → local dev.
const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: "GH1 → GH2",
  keywords: [
    "Grasshopper 2",
    "Grasshopper 1",
    "Rhino 9",
    "GH2",
    "computational design",
    "parametric design",
    "Display Rules",
    "Pin Modifiers",
  ],
  openGraph: {
    type: "website",
    url: "/",
    siteName: "GH1 → GH2",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-glass-density="clear"
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased bg-[#F4F3EE] text-[#141517]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-[#141517] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#F4F3EE]"
        >
          Skip to main content
        </a>
        <AppChromeProvider>{children}</AppChromeProvider>
      </body>
    </html>
  );
}
