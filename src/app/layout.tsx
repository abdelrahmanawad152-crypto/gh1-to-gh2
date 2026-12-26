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

export const metadata: Metadata = {
  title: "GH1 → GH2 — The Paradigm Shift",
  description:
    "Architectural guide and interactive sandbox for experienced Grasshopper 1 users entering Grasshopper 2 in Rhino 9.",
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
