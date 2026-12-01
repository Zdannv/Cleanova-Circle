import prisma from "./prisma";
import { brandEmail, esc, sendMail } from "./mail";
import { notify } from "./notify";
import { siteUrl } from "./sign";
import { orderNumber } from "./order-status";

/** Batas stok yang dianggap menipis di email admin (sama dengan banner dasbor admin). */
export const LOW_STOCK = 5;

export type StockAfterSale = { name: string; stock: number };

type PaidOrder = {
  id: string;
  shippingName: string;
  totalAmount: number;
  courier: string | null;
  courierService: string | null;
  OrderItem: { name: string; quantity: number }[];
};

const rupiah = (n: number) => `Rp${n.toLocaleString("id-ID")}`;

/**
 * Kabari semua admin bahwa ada pesanan lunas yang perlu dikemas, plus peringatan stok
 * (minus = terjual melebihi stok, perlu ditindaklanjuti ke pembeli). Best-effort: tidak pernah melempar error.
 */
export async function alertAdminsPaidOrder(order: PaidOrder, stock: StockAfterSale[]) {
  try {
    const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true, email: true } });
    if (admins.length === 0) return;

    const no = orderNumber(order.id);
    const short = stock.filter((s) => s.stock < 0);
    const low = stock.filter((s) => s.stock >= 0 && s.stock <= LOW_STOCK);
    const title = short.length ? `Stok kurang — pesanan #${no} sudah lunas` : `Pesanan baru #${no} sudah lunas`;
    const summary = `${order.shippingName} · ${rupiah(order.totalAmount)} · ${order.OrderItem.reduce((a, it) => a + it.quantity, 0)} barang`;
    const href = `/admin/orders?buka=${order.id}`;

    await Promise.all(
      admins.map((a) =>
        notify(a.id, {
          type: "admin-order",
          title,
          body: short.length ? `${summary}. Stok ${short.map((s) => s.name).join(", ")} tidak cukup.` : `${summary}. Siap dikemas.`,
          href,
        })
      )
    );

    const items = order.OrderItem.map((it) => `<li>${esc(it.name)} × ${it.quantity}</li>`).join("");
    const shortHtml = short.length
      ? `<div style="margin:16px 0;padding:14px 16px;border-radius:12px;background:#fdecec;color:#8a1c1c;font-size:14px;line-height:1.5;">
           <strong>Stok tidak cukup.</strong> Pembayaran sudah masuk, tapi stok berikut kini minus:
           <ul style="margin:8px 0 0;padding-left:18px;">${short.map((s) => `<li>${esc(s.name)}: ${s.stock}</li>`).join("")}</ul>
           Cek gudang. Kalau barangnya memang habis, hubungi pembeli untuk menunggu restock atau batalkan pesanan (stok dan kuota voucher dikembalikan otomatis, dana dikembalikan lewat Midtrans).
         </div>`
      : "";
    const lowHtml = low.length
      ? `<p style="font-size:14px;color:#6b5b2a;">Stok menipis: ${low.map((s) => `${esc(s.name)} (sisa ${s.stock})`).join(", ")}.</p>`
      : "";
    const html = brandEmail({
      eyebrow: "Pesanan lunas",
      title,
      bodyHtml: `
        <p style="font-size:15px;line-height:1.6;color:#3b3355;">${esc(summary)}${order.courier ? ` · ${esc(order.courier.toUpperCase())} ${esc((order.courierService ?? "").toUpperCase())}` : ""}</p>
        <ul style="font-size:14px;line-height:1.6;color:#3b3355;padding-left:18px;">${items}</ul>
        ${shortHtml}${lowHtml}`,
      cta: { href: `${siteUrl()}${href}`, label: "Buka pesanan" },
    });

    await Promise.all(admins.filter((a) => a.email).map((a) => sendMail(a.email!, `[Admin] ${title}`, html)));
  } catch (err) {
    console.error("[admin-alerts] gagal mengirim notifikasi admin:", err);
  }
}
