import type { Metadata } from "next";
import Link from "next/link";
import InfoShell from "../../components/InfoShell";
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from "../../components/SocialIcons";
import { formatPhoneDisplay, getContact, waLink } from "../../lib/contact";

export const metadata: Metadata = {
  title: "Kontak · Cleanova",
  description: "Hubungi Cleanova lewat WhatsApp, Instagram, atau TikTok untuk pertanyaan produk, pesanan, dan kerja sama.",
};

export default async function ContactPage() {
  const c = await getContact();
  const handle = c.instagram.match(/instagram\.com\/([^/?#]+)/)?.[1];
  const cards = [
    {
      href: waLink(c, "Halo admin Cleanova, saya mau bertanya."),
      icon: <WhatsAppIcon className="h-5 w-5" />,
      label: "WhatsApp admin",
      value: formatPhoneDisplay(c.whatsappNumber) ?? "Chat sekarang",
      note: "Pesanan, klaim, dan pertanyaan produk",
      primary: true,
    },
    { href: c.instagram, icon: <InstagramIcon className="h-5 w-5" />, label: "Instagram", value: handle ? `@${handle}` : "Cleanova", note: "Tips, video, dan promo terbaru" },
    { href: c.tiktok, icon: <TikTokIcon className="h-5 w-5" />, label: "TikTok", value: "Cleanova", note: "Tutorial singkat & before–after" },
    {
      // Membuka popup form kolaborasi di footer (components/CollabDialog).
      href: "#kolaborasi",
      internal: true,
      icon: (
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z" />
        </svg>
      ),
      label: "Kolaborasi",
      value: "Reseller, event & brand",
      note: "Isi form singkat, tim kami yang menghubungi",
    },
  ];

  return (
    <InfoShell
      eyebrow="Bantuan"
      title="Ngobrol"
      accent="dengan kami."
      intro="Admin kami siap membantu soal produk, pesanan, dan cara merawat perhiasanmu."
      current="/kontak"
    >
      <div className="not-prose grid gap-3 sm:grid-cols-2">
        {cards.map((card) => (
          <a
            key={card.label}
            href={card.href}
            {...("internal" in card && card.internal ? {} : { target: "_blank", rel: "noopener noreferrer" })}
            className={`group flex flex-col rounded-3xl p-6 transition-colors ${
              card.primary ? "bg-plum-deep text-white hover:bg-plum sm:col-span-2" : "border border-stone-200/80 bg-white hover:border-plum/40"
            }`}
            style={{ textDecoration: "none" }}
          >
            <span className={`grid h-11 w-11 place-items-center rounded-2xl ${card.primary ? "bg-white/15 text-white" : "bg-lavender-soft text-plum"}`}>{card.icon}</span>
            <span className={`mt-5 text-xs font-semibold uppercase tracking-[0.18em] ${card.primary ? "text-lavender" : "text-stone-400"}`}>{card.label}</span>
            <span className={`mt-1 text-xl font-semibold ${card.primary ? "text-white" : "text-ink"}`}>{card.value}</span>
            <span className={`mt-1 text-sm ${card.primary ? "text-white/70" : "text-stone-500"}`}>{card.note}</span>
          </a>
        ))}
      </div>

      <h2>Sebelum menghubungi</h2>
      <ul>
        <li>Soal pesanan? Siapkan <strong>nomor pesanan</strong> (8 karakter di email invoice) — atau lacak sendiri di <Link href="/shop/pesanan">halaman pesanan</Link>.</li>
        <li>Mau klaim barang rusak/kurang? Baca dulu <Link href="/kebijakan/pengembalian">kebijakan pengembalian</Link> dan siapkan video unboxing.</li>
        <li>Lupa password? Atur ulang lewat <Link href="/lupa-password">halaman lupa password</Link>.</li>
      </ul>
    </InfoShell>
  );
}
