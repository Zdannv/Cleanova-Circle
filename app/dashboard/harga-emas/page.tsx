import type { Metadata } from "next";
import { getMetalQuote, type MetalQuote } from "../../../lib/metal-prices";
import HargaEmasClient from "./HargaEmasClient";

export const metadata: Metadata = { title: "Harga Emas Live · Cleanova Circle", robots: { index: false } };

export default async function HargaEmasPage() {
  let initial: MetalQuote | null = null;
  try {
    initial = await getMetalQuote();
  } catch (err) {
    console.error("[harga-emas] harga awal gagal dimuat:", err);
  }
  return <HargaEmasClient initial={initial} />;
}
