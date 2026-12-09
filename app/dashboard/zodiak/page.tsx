import type { Metadata } from "next";
import { connection } from "next/server";
import { jakartaYearMonth, zodiacFor } from "../../../lib/zodiac";
import ZodiakClient from "./ZodiakClient";

export const metadata: Metadata = { title: "Zodiak Kilau · Cleanova Circle", robots: { index: false } };

export default async function ZodiakPage() {
  // Render per permintaan, bukan saat build: bulan & "hari ini" harus selalu tanggal sekarang.
  await connection();
  // eslint-disable-next-line react-hooks/purity -- dihitung sekali per request di server
  const { year, month, day } = jakartaYearMonth(Date.now());
  return <ZodiakClient year={year} month={month} today={day} season={zodiacFor(month, day).key} />;
}
