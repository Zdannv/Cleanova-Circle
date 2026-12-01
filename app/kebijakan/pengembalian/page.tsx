import type { Metadata } from "next";
import Link from "next/link";
import InfoShell from "../../../components/InfoShell";

export const metadata: Metadata = {
  title: "Pengembalian & refund · Cleanova",
  description: "Cara mengajukan klaim barang rusak, salah kirim, atau kurang, serta ketentuan refund di Cleanova Shop.",
};

export default function ReturnPolicyPage() {
  return (
    <InfoShell
      eyebrow="Bantuan"
      title="Pengembalian"
      accent="& refund."
      intro="Kami ingin setiap paket sampai dalam keadaan sempurna. Kalau ada yang tidak beres, begini cara kami menyelesaikannya."
      updated="30 November 2026"
      current="/kebijakan/pengembalian"
    >
      <h2>Kapan bisa mengajukan klaim</h2>
      <ul>
        <li>Produk <strong>rusak atau bocor</strong> saat diterima.</li>
        <li>Produk yang diterima <strong>salah</strong> (varian/jenis berbeda dari pesanan).</li>
        <li>Jumlah barang <strong>kurang</strong> dari yang tertera di pesanan.</li>
      </ul>
      <p>
        Karena produk kami adalah cairan perawatan yang tersegel, kami tidak menerima pengembalian karena berubah pikiran atau produk yang
        segelnya sudah dibuka dan dipakai — kecuali ada cacat produksi.
      </p>

      <h2>Syarat klaim</h2>
      <ol>
        <li>Ajukan paling lambat <strong>2 × 24 jam</strong> setelah paket diterima (mengacu pada status kurir).</li>
        <li>Sertakan <strong>video unboxing</strong> tanpa jeda sejak paket masih tersegel, plus foto label pengiriman.</li>
        <li>Sebutkan nomor pesanan (8 karakter di email invoice, mis. #A1B2C3D4).</li>
      </ol>

      <h2>Cara mengajukan</h2>
      <p>
        Hubungi kami lewat <Link href="/kontak">WhatsApp admin</Link> atau buka <Link href="/shop/pesanan">halaman pesanan</Link> lalu pilih
        &ldquo;Chat WhatsApp&rdquo;. Tim kami membalas di jam kerja dan memutuskan klaim paling lambat 3 hari kerja setelah bukti lengkap.
      </p>

      <h2>Penyelesaian</h2>
      <ul>
        <li><strong>Kirim ulang</strong> produk pengganti tanpa biaya ongkir, atau</li>
        <li><strong>Refund</strong> sesuai nilai barang yang bermasalah ke metode pembayaran semula atau rekening atas nama pembeli, diproses maksimal 7 hari kerja setelah klaim disetujui.</li>
      </ul>
      <p>Untuk klaim yang disetujui, kamu tidak perlu mengirim balik barang kecuali kami minta.</p>

      <h2>Pembatalan pesanan</h2>
      <p>
        Pesanan yang belum dibayar otomatis batal setelah batas waktu pembayaran (23 jam). Pesanan yang sudah dibayar tapi belum dikirim
        bisa dibatalkan lewat WhatsApp admin; dana dikembalikan penuh.
      </p>

      <h2>Paket terlambat atau hilang</h2>
      <p>
        Lacak status dengan nomor resi di halaman pesanan. Kalau paket tidak bergerak lebih dari 3 hari atau dinyatakan hilang oleh kurir,
        hubungi kami — kami bantu klaim ke kurir dan mengirim ulang setelah klaim disetujui.
      </p>
    </InfoShell>
  );
}
