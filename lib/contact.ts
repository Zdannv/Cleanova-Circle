import prisma from "./prisma";
import { resolveSections, resolveWhatsappUrl } from "./landing";

export type Contact = {
  whatsappUrl: string;
  whatsappNumber: string | null; // 62xxxxxxxx
  instagram: string;
  tiktok: string;
  shopee: string;
  tiktokShop: string;
  collabUrl: string;
  /** Nomor WA kolaborasi (62xxxxxxxx) bila bisa dibaca dari collabUrl. */
  collabNumber: string | null;
};

/** Kontak resmi diambil dari pengaturan Landing Page (bisa diubah admin). */
export async function getContact(): Promise<Contact> {
  const lp = await prisma.landingPage.findUnique({ where: { id: "default" }, select: { whatsappUrl: true, sections: true } }).catch(() => null);
  const links = resolveSections(lp?.sections).links;
  const whatsappUrl = resolveWhatsappUrl(lp?.whatsappUrl);
  const number = whatsappUrl.match(/wa\.me\/(\d+)/)?.[1] ?? whatsappUrl.match(/phone=(\d+)/)?.[1] ?? null;
  return {
    whatsappUrl,
    whatsappNumber: number,
    instagram: links.instagram,
    tiktok: links.tiktok,
    shopee: links.shopee,
    tiktokShop: links.tiktokShop,
    collabUrl: links.waCollab,
    collabNumber: links.waCollab.match(/wa\.me\/(\d{8,})/)?.[1] ?? links.waCollab.match(/[?&]phone=(\d{8,})/)?.[1] ?? number,
  };
}

/** Link WA ke admin dengan pesan yang sudah terisi. */
export function waLink(contact: Contact, text: string): string {
  return contact.whatsappNumber ? `https://wa.me/${contact.whatsappNumber}?text=${encodeURIComponent(text)}` : contact.whatsappUrl;
}

export function formatPhoneDisplay(num: string | null): string | null {
  if (!num) return null;
  const local = num.startsWith("62") ? `0${num.slice(2)}` : num;
  return local.replace(/(\d{4})(\d{4})(\d+)/, "$1-$2-$3");
}
