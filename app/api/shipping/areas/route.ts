import { NextRequest, NextResponse } from "next/server";
import { searchArea } from "../../../../lib/biteship";
import { clientIp, hitRateLimit } from "../../../../lib/rate-limit";

/**
 * GET /api/shipping/areas?input=<teks>
 * Autocomplete area tujuan (kecamatan / kode pos) via Biteship Maps API.
 */
export async function GET(req: NextRequest) {
  try {
    const input = req.nextUrl.searchParams.get("input") || "";

    if (input.trim().length < 3) {
      return NextResponse.json({ success: true, areas: [] });
    }

    // Pencarian dipanggil tiap ketikan (dengan debounce), jadi batasnya longgar.
    const limit = await hitRateLimit(`areas:ip:${clientIp(req.headers)}`, 120, 10 * 60 * 1000);
    if (!limit.ok) {
      return NextResponse.json({ success: false, areas: [], error: "Terlalu banyak pencarian. Tunggu sebentar lalu coba lagi." }, { status: 429 });
    }

    const result = await searchArea(input);

    if (!result.success) {
      // Tetap balas 200 dengan areas kosong supaya frontend tidak crash;
      // sertakan pesan untuk debugging.
      return NextResponse.json({ success: false, areas: [], error: result.error });
    }

    return NextResponse.json({ success: true, areas: result.areas });
  } catch (err) {
     
    console.error("[api/shipping/areas] error:", err instanceof Error ? err.message : err);
    return NextResponse.json({ success: false, areas: [], error: "Internal error" });
  }
}
