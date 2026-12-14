import type { Metadata } from "next";
import localFont from "next/font/local";
import "../globals.css";

const inter = localFont({ src: "../fonts/Inter-latin.woff2", weight: "300 700", variable: "--font-inter", display: "swap" });
const montserrat = localFont({ src: "../fonts/Montserrat-latin.woff2", weight: "400 700", variable: "--font-montserrat", display: "swap" });

export const metadata: Metadata = {
  title: "StayOnSite · Signering",
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
  icons: { icon: "/favicon.svg" },
};

// Egen rot utan marknadsföringsskript eller externa typsnitt.
export default function SigningLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sv">
      <body className={`${inter.variable} ${montserrat.variable} min-h-screen bg-secondary antialiased`}>
        {children}
      </body>
    </html>
  );
}
