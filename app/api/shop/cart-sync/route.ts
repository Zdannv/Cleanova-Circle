import { NextResponse } from "next/server";
import prisma from "../../../../lib/prisma";

// Mengembalikan data terbaru produk aktif untuk menyelaraskan keranjang di browser
// (hapus produk yang sudah tidak dijual, perbarui harga/stok/gambar).
export async function POST(req: Request) {
  let ids: unknown;
  try {
    ({ ids } = await req.json());
  } catch {
    return NextResponse.json({ error: "Body tidak valid." }, { status: 400 });
  }
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 50 || !ids.every((id) => typeof id === "string")) {
    return NextResponse.json({ products: [] });
  }

  const products = await prisma.product.findMany({
    where: { id: { in: ids as string[] }, isActive: true },
    select: { id: true, name: true, price: true, imageUrl: true, stock: true, weight: true },
  });
  return NextResponse.json({ products });
}
