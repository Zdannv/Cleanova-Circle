import type { Metadata } from "next";
import Link from "next/link";
import InfoShell from "../../../components/InfoShell";

export const metadata: Metadata = {
  title: "Kebijakan privasi · Cleanova",
  description: "Data apa yang dikumpulkan Cleanova, untuk apa dipakai, dengan siapa dibagikan, dan bagaimana kamu mengaturnya.",
};

export default function PrivacyPage() {
  return (
    <InfoShell
      eyebrow="Bantuan"
      title="Kebijakan"
      accent="privasi."
      intro="Kami hanya mengumpulkan data yang perlu untuk mengirim pesanan dan menjalankan Cleanova Circle — dan kamu tetap memegang kendali."
      updated="2 Desember 2026"
      current="/kebijakan/privasi"
    >
      <h2>Data yang kami kumpulkan</h2>
      <ul>
        <li><strong>Akun:</strong> nama, email dan/atau nomor HP, password (disimpan terenkripsi), dan avatar.</li>
        <li><strong>Pesanan:</strong> nama penerima, nomor HP, email, alamat pengiriman, isi pesanan, dan status pembayaran.</li>
        <li><strong>Aktivitas Circle:</strong> progres video, catatan, bookmark, komentar, isi Lemari Perhiasan (nama, jenis, foto, jadwal rawat), dan postingan Galeri Kilau.</li>
        <li><strong>Teknis:</strong> alamat IP untuk keamanan (pembatasan percobaan login) dan statistik kunjungan anonim.</li>
      </ul>

      <h2>Untuk apa data dipakai</h2>
      <ul>
        <li>Memproses pembayaran, mengirim pesanan, dan mengabarkan status serta nomor resi.</li>
        <li>Menjalankan fitur Circle, termasuk email pengingat rawat yang kamu aktifkan di Lemari Perhiasan.</li>
        <li>Mengirim promo & tips — <strong>hanya bila kamu setuju</strong>. Setiap email promo memiliki tautan berhenti berlangganan, dan kamu bisa mematikannya di halaman Profil.</li>
        <li>Menjaga keamanan akun dan mencegah penyalahgunaan.</li>
      </ul>

      <h2>Pihak yang menerima data</h2>
      <p>Kami tidak menjual data pribadimu. Data dibagikan seperlunya kepada penyedia layanan yang membantu kami:</p>
      <ul>
        <li><strong>Midtrans</strong> — pemrosesan pembayaran.</li>
        <li><strong>Biteship & kurir</strong> — perhitungan ongkir dan pengiriman (nama, nomor HP, alamat).</li>
        <li><strong>Supabase & Vercel</strong> — penyimpanan data, foto, dan hosting situs.</li>
        <li><strong>Google (Gmail)</strong> — pengiriman email transaksi dan pengingat.</li>
      </ul>

      <h2>Penyimpanan & keamanan</h2>
      <p>
        Password disimpan dengan hash bcrypt, koneksi situs memakai HTTPS, dan akses panel admin dibatasi. Data pesanan disimpan selama
        diperlukan untuk keperluan transaksi, garansi, dan pembukuan.
      </p>

      <h2>Hak kamu</h2>
      <p>Sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi, kamu berhak:</p>
      <ul>
        <li>mengakses dan memperbaiki data akunmu (sebagian bisa langsung di halaman Profil);</li>
        <li>menarik persetujuan email promo kapan saja;</li>
        <li>menghapus akunmu sendiri lewat halaman Profil, atau meminta salinan maupun penghapusan datamu.</li>
      </ul>
      <p>
        Menghapus akun ikut menghapus Lemari, Galeri, ulasan, komentar, dan fotonya. Catatan pesanan tetap disimpan seperti dijelaskan di
        atas. Untuk permintaan lain, ajukan lewat <Link href="/kontak">kontak kami</Link>. Kami menindaklanjuti paling lambat 3 × 24 jam setelah identitasmu
        terverifikasi.
      </p>

      <h2>Cookie</h2>
      <p>
        Kami memakai cookie yang diperlukan untuk login dan menyimpan isi keranjang di perangkatmu, serta analitik kunjungan yang tidak
        mengidentifikasi pribadi.
      </p>
    </InfoShell>
  );
}
