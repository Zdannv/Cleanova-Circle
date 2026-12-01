import { z } from "zod";

export const RegisterSchema = z.object({
  name: z
    .string({ error: "Nama wajib diisi." })
    .trim()
    .min(1, "Nama wajib diisi."),
  email: z
    .string({ error: "Email wajib diisi." })
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid.")
    .toLowerCase(),
  password: z
    .string({ error: "Password wajib diisi." })
    .min(6, "Password minimal 6 karakter."),
  acceptsMarketing: z
    .boolean()
    .default(false),
});

export const BroadcastSchema = z.object({
  subject: z
    .string({ error: "Subjek wajib diisi." })
    .trim()
    .min(1, "Subjek wajib diisi."),
  htmlBody: z
    .string({ error: "Isi pesan wajib diisi." })
    .trim()
    .min(1, "Isi pesan wajib diisi."),
});


/** Batas panjang teks dari member (dicek di server, juga dipasang sebagai maxLength di form). */
export const COMMENT_MAX = 1000;
export const NOTE_MAX = 2000;
