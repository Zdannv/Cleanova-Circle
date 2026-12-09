import { getMetalQuote } from "../../../lib/metal-prices";

/**
 * Harga emas & perak terbaru (JSON) untuk halaman Harga Emas Live.
 * Data publik; hasil fetch di-cache 20 detik di server dan di CDN Vercel,
 * jadi banyak pengunjung tetap hanya memicu sedikit permintaan ke sumber harga.
 */
export async function GET() {
  try {
    const quote = await getMetalQuote();
    return Response.json(quote, {
      headers: { "Cache-Control": "public, max-age=0, s-maxage=20, stale-while-revalidate=40" },
    });
  } catch (err) {
    console.error("[harga-logam] gagal mengambil harga:", err);
    return Response.json({ error: "Sumber harga sedang tidak bisa dihubungi. Coba lagi sebentar lagi." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
