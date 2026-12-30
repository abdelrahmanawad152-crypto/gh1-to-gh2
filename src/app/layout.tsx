import type { Metadata } from "next";
import {
  Cinzel,
  Inter,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { AppChromeProvider } from "@/components/chrome/AppChromeProvider";
import { getSiteUrl } from "@/lib/site-url";
import "./globals.css";

const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cinzel",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const SITE_TITLE = "GH1 — TO — GH2 | Rhino 9 Grasshopper Transition";
const SITE_DESCRIPTION =
  "Move your existing Grasshopper 1 workflows into Rhino 9 Grasshopper 2, one habit at a time: 3-act interactive studio, 8 architectural shifts, live refactor workbench, and Hopper AI grounded in 2,031 official docs.";

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s · GH1 — TO — GH2",
  },
  description: SITE_DESCRIPTION,
  applicationName: "GH1 — TO — GH2",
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
    siteName: "GH1 — TO — GH2",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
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
      className={`${cinzel.variable} ${inter.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable} bg-[#050608] text-[#F6F2EA]`}
    >
      <body className="font-sans antialiased bg-[#050608] text-[#F6F2EA]">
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
