import Link from "next/link";
import prisma from "../../lib/prisma";
import { AdminPageHeader, Badge, Card, StatCard, btn } from "./ui";

export const dynamic = "force-dynamic";

const rupiah = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

const STATUS_LABEL: Record<string, { label: string; tone: "neutral" | "brand" | "success" | "warning" | "danger" | "info" }> = {
  PENDING: { label: "Menunggu bayar", tone: "warning" },
  PAID: { label: "Dibayar", tone: "info" },
  PACKED: { label: "Dikemas", tone: "brand" },
  SHIPPED: { label: "Dikirim", tone: "brand" },
  COMPLETED: { label: "Selesai", tone: "success" },
  CANCELLED: { label: "Batal", tone: "danger" },
};

export default async function AdminOverviewPage() {
  const [members, videos, articles, products, toProcess, revenue, recentMembers, recentOrders, featuredVideos] = await Promise.all([
    prisma.user.count({ where: { role: "USER" } }),
    prisma.video.count(),
    prisma.article.count(),
    prisma.product.count({ where: { isActive: true } }),
    prisma.order.count({ where: { status: { in: ["PAID", "PACKED"] } } }),
    prisma.order.aggregate({ _sum: { totalAmount: true }, where: { status: { in: ["PAID", "PACKED", "SHIPPED", "COMPLETED"] } } }),
    prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, name: true, email: true, phone: true, createdAt: true, avatar: true } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, shippingName: true, totalAmount: true, status: true, createdAt: true } }),
    prisma.video.count({ where: { isFeatured: true } }),
  ]);
  const [jewelryItems, lemariUsers, glowPending, glowApproved] = await Promise.all([
    prisma.jewelryItem.count(),
    prisma.jewelryItem.groupBy({ by: ["userId"] }).then((g) => g.length),
    prisma.glowPost.count({ where: { status: "PENDING" } }),
    prisma.glowPost.count({ where: { status: "APPROVED" } }),
  ]);

  const quick = [
    { label: "Tambah video", href: "/admin/videos?new=1", text: "Upload MP4 atau link YouTube" },
    { label: "Tulis artikel", href: "/admin/articles?new=1", text: "Markdown atau import .docx" },
    { label: "Edit landing page", href: "/admin/landing", text: "Ganti foto, video & teks" },
    { label: "Tambah produk", href: "/admin/products", text: "Harga, stok & foto produk" },
  ];

  return (
    <>
      <AdminPageHeader
        title="Ringkasan"
        description="Gambaran cepat komunitas dan toko Cleanova hari ini."
        actions={
          <Link href="/" target="_blank" className={btn.secondary}>
            Lihat website ↗
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Member" value={members} hint="Akun komunitas terdaftar" href="/admin/members" />
        <StatCard label="Video" value={videos} hint={`${featuredVideos} tampil di spotlight`} href="/admin/videos" />
        <StatCard label="Artikel" value={articles} href="/admin/articles" />
        <StatCard label="Pesanan perlu diproses" value={toProcess} hint={`${products} produk aktif`} href="/admin/orders" />
      </div>

      <div className="mt-4 rounded-2xl bg-plum p-6 text-white sm:p-7">
        <p className="text-sm text-white/70">Total penjualan (pesanan dibayar)</p>
        <p className="mt-2 text-4xl font-semibold tracking-tight">{rupiah(revenue._sum.totalAmount ?? 0)}</p>
      </div>

      {glowPending > 0 && (
        <Link href="/admin/galeri" className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-semibold text-amber-900 hover:border-amber-300 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <span>{glowPending} foto before–after menunggu ditinjau di Galeri Kilau</span>
          <span aria-hidden="true">Tinjau →</span>
        </Link>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4">
        <StatCard label="Lemari Perhiasan" value={jewelryItems} hint={`perhiasan dicatat oleh ${lemariUsers} member`} />
        <StatCard label="Galeri Kilau" value={glowApproved} hint={glowPending ? `tampil · ${glowPending} menunggu` : "postingan tampil"} href="/admin/galeri" />
      </div>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-stone-500">Aksi cepat</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quick.map((q) => (
            <Link key={q.href} href={q.href} className="group rounded-2xl border border-stone-200/80 bg-white p-5 transition-colors hover:border-plum/40 dark:border-stone-800 dark:bg-stone-900">
              <p className="flex items-center justify-between font-semibold">
                {q.label}
                <span className="text-plum transition-transform group-hover:translate-x-0.5 dark:text-lavender">→</span>
              </p>
              <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">{q.text}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card title="Member terbaru" actions={<Link href="/admin/members" className="text-sm font-semibold text-plum dark:text-lavender">Semua</Link>}>
          {recentMembers.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada member.</p>
          ) : (
            <ul className="divide-y divide-stone-100 dark:divide-stone-800">
              {recentMembers.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{m.name}</p>
                    <p className="truncate text-xs text-stone-500">{m.email || m.phone || "—"}</p>
                  </div>
                  <p className="whitespace-nowrap text-xs text-stone-400">{m.createdAt.toLocaleDateString("id-ID", { day: "numeric", month: "short" })}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Pesanan terbaru" actions={<Link href="/admin/orders" className="text-sm font-semibold text-plum dark:text-lavender">Semua</Link>}>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada pesanan.</p>
          ) : (
            <ul className="divide-y divide-stone-100 dark:divide-stone-800">
              {recentOrders.map((o) => {
                const s = STATUS_LABEL[o.status] ?? { label: o.status, tone: "neutral" as const };
                return (
                  <li key={o.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{o.shippingName}</p>
                      <p className="text-xs text-stone-500">{rupiah(o.totalAmount)}</p>
                    </div>
                    <Badge tone={s.tone}>{s.label}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
