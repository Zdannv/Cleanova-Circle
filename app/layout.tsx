import type { Metadata, Viewport } from "next";
import { Geist_Mono, Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "../components/AuthProvider";
import { Toaster } from "sonner";
import { Analytics } from "@vercel/analytics/next";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const description =
  "Skincare untuk perhiasan: pembersih perhiasan plant-based, 0% alkohol & 0% amonia, plus komunitas edukasi perawatan Cleanova Circle.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL || "http://localhost:3000"),
  title: "Cleanova — Skincare untuk Perhiasan",
  description,
  applicationName: "Cleanova",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Cleanova",
    title: "Cleanova — Skincare untuk Perhiasan",
    description,
  },
  twitter: { card: "summary_large_image", title: "Cleanova — Skincare untuk Perhiasan", description },
};

// Zoom tidak dikunci (aksesibilitas). Input 16px di HP mencegah auto-zoom iOS — lihat globals.css.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f5fb" },
    { media: "(prefers-color-scheme: dark)", color: "#110f1b" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${jakarta.variable} ${newsreader.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AuthProvider>{children}</AuthProvider>
        <Toaster richColors position="top-right" closeButton />
        <Analytics />
      </body>
    </html>
  );
}

