import { z } from "zod";

/** Jenis kerja sama yang bisa dipilih di form kolaborasi (footer & halaman kontak). */
export const COLLAB_TYPES = [
  { key: "reseller", label: "Reseller / agen", hint: "Jual ulang produk Cleanova" },
  { key: "toko", label: "Toko perhiasan & jasa cuci", hint: "Titip jual atau pakai di toko" },
  { key: "distributor", label: "Distributor / ritel", hint: "Pemesanan partai besar" },
  { key: "konten", label: "Konten & influencer", hint: "Review, endorse, afiliasi" },
  { key: "event", label: "Event, bazar & pop-up", hint: "Booth atau sponsor acara" },
  { key: "b2b", label: "Corporate gift / B2B", hint: "Souvenir & hampers kantor" },
  { key: "media", label: "Media & liputan", hint: "Wawancara atau artikel" },
  { key: "lainnya", label: "Lainnya", hint: "Ide kerja sama lain" },
] as const;

export type CollabType = (typeof COLLAB_TYPES)[number]["key"];

export const collabTypeLabel = (key: string) => COLLAB_TYPES.find((t) => t.key === key)?.label ?? "Lainnya";

/** Nomor HP Indonesia → format 62xxxxxxxx, atau null bila tidak valid. */
export function normalizePhoneID(raw: string): string | null {
  let d = raw.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (d.startsWith("0")) d = `62${d.slice(1)}`;
  else if (d.startsWith("8")) d = `62${d}`;
  return /^62\d{8,13}$/.test(d) ? d : null;
}

const oneLine = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((s) => s.replace(/\s+/g, " "));

export const COLLAB_MESSAGE_MIN = 20;
export const COLLAB_MESSAGE_MAX = 2000;

export const CollabSchema = z.object({
  type: z.enum(COLLAB_TYPES.map((t) => t.key) as [CollabType, ...CollabType[]], { error: "Pilih jenis kerja sama." }),
  name: oneLine(80).pipe(z.string().min(2, "Isi nama lengkapmu.")),
  company: oneLine(100).optional().default(""),
  email: z.string().trim().toLowerCase().max(120).pipe(z.email("Email belum benar.")),
  phone: z
    .string()
    .trim()
    .max(25)
    .transform((s, ctx) => {
      const p = normalizePhoneID(s);
      if (!p) {
        ctx.addIssue({ code: "custom", message: "Nomor WhatsApp belum benar. Contoh: 0812 3456 7890" });
        return z.NEVER;
      }
      return p;
    }),
  city: oneLine(60).optional().default(""),
  social: oneLine(200).optional().default(""),
  message: z
    .string()
    .trim()
    .min(COLLAB_MESSAGE_MIN, `Ceritakan idemu minimal ${COLLAB_MESSAGE_MIN} karakter.`)
    .max(COLLAB_MESSAGE_MAX, `Maksimal ${COLLAB_MESSAGE_MAX} karakter.`),
});

export type CollabInput = z.input<typeof CollabSchema>;
export type CollabData = z.output<typeof CollabSchema>;
