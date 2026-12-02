# Cleanova

Situs [www.cleanova.id](https://www.cleanova.id): landing page, toko online (Cleanova Shop), komunitas member (Cleanova Circle), dan panel admin dalam satu aplikasi Next.js.

| Area | Path | Isi |
| --- | --- | --- |
| Landing | `/` | Konten diatur dari Admin → Landing Page |
| Shop | `/shop` | Katalog, keranjang, voucher, checkout Midtrans, ongkir Biteship, lacak pesanan |
| Circle | `/dashboard` | Cek Kilau, Lemari Perhiasan, Galeri Kilau, video & artikel, lencana, notifikasi, verifikasi email & hapus akun di Profil |
| Artikel publik | `/artikel` | Pratinjau artikel untuk SEO, sisanya khusus member |
| Admin | `/admin` | Pesanan, produk, voucher, member, konten, moderasi, broadcast |

## Teknologi

Next.js 16 (App Router, `proxy.ts`), React 19, Tailwind CSS 4, Prisma 7 + PostgreSQL (Supabase), NextAuth 4 (kredensial), Supabase Storage, Midtrans Snap, Biteship, Nodemailer (Gmail SMTP), Vercel.

Situs hanya punya tampilan terang (`color-scheme: only light`). Jangan menambah kelas `dark:`.

## Menjalankan di lokal

```bash
npm install
cp .env.example .env   # lalu isi nilainya
npm run dev
```

Skrip lain: `npm run lint`, `npm test`, `npm run build`.

> **Penting:** `.env` lokal saat ini menunjuk ke database produksi. Apa pun yang ditulis dari lokal langsung tampil di situs live.

## Variabel lingkungan

Lihat `.env.example`. Yang wajib di Vercel:

- `DATABASE_URL`, `DIRECT_URL`: koneksi Postgres (pooler dan langsung).
- `NEXTAUTH_SECRET`, `NEXTAUTH_URL`: login gagal tanpa secret; URL dipakai untuk link di email dan sitemap.
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`: storage. Kunci service role hanya di server, untuk izin unggah sekali pakai.
- `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION`.
- `BITESHIP_API_KEY`, `ORIGIN_AREA_ID`, `ORIGIN_POSTAL_CODE`, `ORIGIN_ADDRESS`, `ORIGIN_CONTACT_NAME`, `ORIGIN_CONTACT_PHONE`.
- `SMTP_USER`, `SMTP_PASS`: invoice, status pesanan, reset password, pengingat, notifikasi admin.
- `CRON_SECRET`: melindungi `/api/cron/*` (jadwal di `vercel.json`).

## Database

Skema ada di `prisma/schema.prisma`; perubahan diterapkan dengan `npx prisma db push`.

**Setiap kali `db push` membuat tabel baru, nyalakan RLS di tabel itu:**

```sql
ALTER TABLE "NamaTabel" ENABLE ROW LEVEL SECURITY;
```

Supabase membuka semua tabel di schema `public` lewat API publiknya, dan kunci anon ikut terkirim ke browser. Aplikasi mengakses database lewat Prisma sebagai `postgres` (melewati RLS), jadi RLS tanpa policy aman untuk aplikasi tapi menutup akses dari luar. Hak akses default untuk `anon`/`authenticated` sudah dicabut, jadi RLS adalah lapis kedua.

## Cron (Vercel)

- `/api/cron/cancel-unpaid` (±07.00 WIB): membatalkan pesanan belum bayar lebih dari 24 jam, setelah cek ulang ke Midtrans, lalu mengirim pengingat bayar pagi.
- `/api/cron/payment-reminders` (±19.00 WIB): pengingat bayar sore. Tiap pesanan hanya diingatkan sekali.
- `/api/cron/track-shipments` (±17.00 WIB): memperbarui perjalanan paket dari Biteship dan menyelesaikan pesanan yang sudah diterima. Tiap cek bisa dikenai biaya Biteship (±Rp10), jadi hasilnya disimpan di `Order.trackingInfo`.
- `/api/cron/care-reminders`: email pengingat perawatan perhiasan dari Lemari.
