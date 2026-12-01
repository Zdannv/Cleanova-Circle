import type { NextConfig } from "next";

// Ambil hostname dari URL Supabase (mis. "https://xxxx.supabase.co" -> "xxxx.supabase.co").
const supabaseHost = (() => {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!raw) return null;
  try {
    return new URL(raw).hostname;
  } catch {
    return raw.replace(/^https?:\/\//, "").replace(/\/.*$/, "") || null;
  }
})();

/**
 * Header keamanan untuk semua halaman. Sengaja tanpa CSP penuh: Snap Midtrans, YouTube,
 * Supabase, dan Vercel Analytics memuat skrip/iframe dari banyak domain, jadi CSP ketat
 * berisiko memutus pembayaran. `frame-ancestors` cukup untuk mencegah situs ini dibingkai pihak lain.
 */
const securityHeaders = [
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      ...(supabaseHost
        ? [
            {
              protocol: 'https' as const,
              hostname: supabaseHost,
              pathname: '/storage/v1/object/public/**',
            },
          ]
        : []),
    ],
  },
};

export default nextConfig;
