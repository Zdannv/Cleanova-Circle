import Link from "next/link";
import Wordmark from "./Wordmark";
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from "./SocialIcons";
import { getContact } from "../lib/contact";
import CollabDialog from "./CollabDialog";

const linkCls = "hover:text-white transition-colors";

/** Footer bersama: landing, toko, halaman kebijakan & kontak. */
export default async function SiteFooter() {
  const c = await getContact();
  const social = "grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white hover:bg-white hover:text-ink transition-colors";

  return (
    <footer className="bg-ink text-stone-400">
      <div className="mx-auto max-w-7xl px-4 pb-10 pt-16 sm:px-6 lg:px-10">
        <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-12 md:gap-12">
          <div className="sm:col-span-2 md:col-span-4">
            <Wordmark className="text-lg text-white" suffix="Circle" />
            <p className="mt-6 max-w-sm text-sm leading-relaxed">
              Skincare untuk perhiasan. Pembersih plant-based yang lembut untuk emas, berlian, dan perak — plus komunitas edukasi perawatan.
            </p>
            <div className="mt-6 flex gap-2">
              <a href={c.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram Cleanova" className={social}><InstagramIcon /></a>
              <a href={c.tiktok} target="_blank" rel="noopener noreferrer" aria-label="TikTok Cleanova" className={social}><TikTokIcon /></a>
              <a href={c.whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp admin Cleanova" className={social}><WhatsAppIcon /></a>
            </div>
          </div>

          <nav aria-label="Belanja" className="md:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white">Belanja</p>
            <ul className="mt-5 space-y-3 text-sm">
              <li><Link href="/shop" className={linkCls}>Katalog</Link></li>
              <li><Link href="/shop/pesanan" className={linkCls}>Lacak pesanan</Link></li>
              <li><Link href="/shop/cart" className={linkCls}>Keranjang</Link></li>
              <li><a href={c.shopee} target="_blank" rel="noopener noreferrer" className={linkCls}>Shopee</a></li>
              <li><a href={c.tiktokShop} target="_blank" rel="noopener noreferrer" className={linkCls}>TikTok Shop</a></li>
            </ul>
          </nav>
          <nav aria-label="Cleanova Circle" className="md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white">Cleanova Circle</p>
            <ul className="mt-5 space-y-3 text-sm">
              <li><Link href="/dashboard/cek-kilau" className={linkCls}>Cek Kilau</Link></li>
              <li><Link href="/dashboard/lemari" className={linkCls}>Lemari Perhiasan</Link></li>
              <li><Link href="/dashboard/galeri" className={linkCls}>Galeri Kilau</Link></li>
              <li><Link href="/dashboard/harga-emas" className={linkCls}>Harga emas live</Link></li>
              <li><Link href="/dashboard/zodiak" className={linkCls}>Zodiak Kilau</Link></li>
              <li><Link href="/artikel" className={linkCls}>Artikel perawatan</Link></li>
              <li><Link href="/register" className={linkCls}>Daftar gratis</Link></li>
            </ul>
          </nav>
          <nav aria-label="Bantuan" className="md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white">Bantuan</p>
            <ul className="mt-5 space-y-3 text-sm">
              <li><Link href="/kontak" className={linkCls}>Kontak</Link></li>
              <li><Link href="/kebijakan/pengembalian" className={linkCls}>Pengembalian &amp; refund</Link></li>
              <li><Link href="/kebijakan/syarat" className={linkCls}>Syarat &amp; ketentuan</Link></li>
              <li><Link href="/kebijakan/privasi" className={linkCls}>Kebijakan privasi</Link></li>
              <li><CollabDialog className={`${linkCls} text-left`} waNumber={c.collabNumber} /></li>
            </ul>
          </nav>
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-white/10 pt-8 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} Cleanova. Semua hak dilindungi.</p>
          <p className="font-serif text-sm italic text-stone-300">Restore your sparkle, gently.</p>
        </div>
      </div>
    </footer>
  );
}
