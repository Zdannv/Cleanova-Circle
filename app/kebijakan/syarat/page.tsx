import type { Metadata } from "next";
import Link from "next/link";
import InfoShell from "../../../components/InfoShell";

export const metadata: Metadata = {
  title: "Syarat & ketentuan · Cleanova",
  description: "Syarat penggunaan Cleanova Shop dan Cleanova Circle: akun, pemesanan, pembayaran, pengiriman, dan konten member.",
};

export default function TermsPage() {
  return (
    <InfoShell
      eyebrow="Bantuan"
      title="Syarat"
      accent="& ketentuan."
      intro="Dengan berbelanja di Cleanova Shop atau memakai Cleanova Circle, kamu menyetujui ketentuan berikut."
      updated="2 Desember 2026"
      current="/kebijakan/syarat"
    >
      <h2>Akun Cleanova Circle</h2>
      <ul>
        <li>Pendaftaran gratis. Isi data yang benar dan jaga kerahasiaan password-mu.</li>
        <li>Satu akun untuk satu orang. Kami boleh menonaktifkan akun yang menyalahgunakan layanan (spam, konten melanggar, atau upaya meretas).</li>
        <li>Kamu bisa menghapus akun kapan saja dari halaman Profil, atau lewat <Link href="/kontak">kontak kami</Link>.</li>
      </ul>

      <h2>Konten yang kamu unggah</h2>
      <ul>
        <li>Foto di Lemari Perhiasan bersifat pribadi dan hanya terlihat olehmu.</li>
        <li>Postingan Galeri Kilau dan komentar terlihat oleh member lain setelah dikurasi. Pastikan foto milikmu sendiri dan tidak memuat data pribadi.</li>
        <li>Kami boleh menolak atau menghapus konten yang tidak relevan, menyesatkan, atau melanggar hukum.</li>
        <li>Postingan Galeri hanya kami tampilkan ulang di media sosial Cleanova bila kamu mencentang izin repost.</li>
      </ul>

      <h2>Pemesanan & harga</h2>
      <ul>
        <li>Harga dalam Rupiah dan dapat berubah sewaktu-waktu; harga yang berlaku adalah yang tertera saat checkout.</li>
        <li>Stok terbatas. Bila produk ternyata habis setelah pembayaran, kami menghubungimu untuk penggantian atau refund penuh.</li>
        <li>Voucher berlaku sesuai syaratnya (masa berlaku, minimal belanja, kuota) dan tidak dapat diuangkan.</li>
      </ul>

      <h2>Pembayaran</h2>
      <p>
        Pembayaran diproses oleh Midtrans. Kami tidak menyimpan data kartu atau rekeningmu. Pesanan diproses setelah pembayaran terkonfirmasi
        dan otomatis batal bila tidak dibayar dalam 23 jam.
      </p>

      <h2>Pengiriman</h2>
      <p>
        Ongkir dihitung otomatis sesuai kurir dan alamat tujuan. Estimasi waktu kirim berasal dari kurir dan bisa berubah. Pastikan alamat
        lengkap dan nomor HP aktif; kendala karena alamat yang salah menjadi tanggung jawab pembeli.
      </p>

      <h2>Pemakaian produk & panduan</h2>
      <p>
        Ikuti petunjuk pada kemasan. Tips di Cleanova Circle (termasuk hasil Cek Kilau) adalah panduan umum perawatan, bukan jaminan hasil
        untuk setiap material. Untuk perhiasan antik, berbatu rapuh, atau bernilai sangat tinggi, konsultasikan ke ahli perhiasan.
      </p>

      <h2>Pengembalian</h2>
      <p>Ketentuan klaim dan refund ada di <Link href="/kebijakan/pengembalian">Kebijakan pengembalian</Link>.</p>

      <h2>Perubahan ketentuan</h2>
      <p>Kami dapat memperbarui ketentuan ini. Perubahan penting akan diumumkan di situs; tanggal pembaruan tercantum di atas.</p>
    </InfoShell>
  );
}
