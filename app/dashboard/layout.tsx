"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import Wordmark from "../../components/Wordmark";
import NotificationBell from "./components/NotificationBell";

const ICONS = {
  home: "m2.25 12 8.954-8.955a1.126 1.126 0 0 1 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25",
  video: "m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z",
  article: "M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 0 1-2.25 2.25M16.5 7.5V18a2.25 2.25 0 0 0 2.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 0 0 2.25 2.25h13.5M6 7.5h3v3H6v-3Z",
  bookmark: "M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z",
  sparkle: "M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z",
  box: "m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z",
  photo: "m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z",
};

type NavLink = { label: string; short?: string; href: string; icon: string };

const NAV_GROUPS: { title: string; links: NavLink[] }[] = [
  {
    title: "Komunitas",
    links: [
      { label: "Beranda", href: "/dashboard", icon: ICONS.home },
      { label: "Video", href: "/dashboard/videos", icon: ICONS.video },
      { label: "Artikel", href: "/dashboard/articles", icon: ICONS.article },
      { label: "Galeri Kilau", short: "Galeri", href: "/dashboard/galeri", icon: ICONS.photo },
    ],
  },
  {
    title: "Perawatanku",
    links: [
      { label: "Cek Kilau", href: "/dashboard/cek-kilau", icon: ICONS.sparkle },
      { label: "Lemari Perhiasan", short: "Lemari", href: "/dashboard/lemari", icon: ICONS.box },
      { label: "Tersimpan", href: "/dashboard/bookmarks", icon: ICONS.bookmark },
    ],
  },
];

const ALL_LINKS = NAV_GROUPS.flatMap((g) => g.links);
const MOBILE_NAV = ["/dashboard", "/dashboard/videos", "/dashboard/cek-kilau", "/dashboard/lemari", "/dashboard/galeri"].map((h) => ALL_LINKS.find((l) => l.href === h)!);

const ADMIN_ICON = "M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z";
const SHOP_ICON = "M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z";
const LOGOUT_ICON = "M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9";

function Icon({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg className={`${className} flex-shrink-0`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}

function Avatar({ avatar, size = 40 }: { avatar?: string | null; size?: number }) {
  return (
    <span className="relative block overflow-hidden rounded-full bg-lavender-soft ring-2 ring-white dark:bg-stone-800 dark:ring-stone-900" style={{ width: size, height: size }}>
      {avatar ? (
        <Image src={`/avatar/${avatar}`} alt="Profil" fill sizes={`${size}px`} className="object-contain p-0.5" />
      ) : (
        <span className="absolute inset-0 grid place-items-center text-plum dark:text-lavender">
          <Icon d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" className="h-1/2 w-1/2" />
        </span>
      )}
    </span>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [collapsed, setCollapsed] = useState(false);
  const user = session?.user as { name?: string | null; role?: string; avatar?: string | null } | undefined;
  const isAdmin = user?.role === "ADMIN";

  const isActive = (href: string) => (href === "/dashboard" ? pathname === href : pathname.startsWith(href));

  return (
    <div className="flex h-screen overflow-hidden bg-mist text-ink font-sans dark:bg-stone-950 dark:text-stone-50">
      {/* Sidebar desktop */}
      <aside
        className={`relative z-20 hidden flex-col border-r border-stone-200/80 bg-white transition-[width] duration-300 dark:border-stone-800 dark:bg-stone-900 md:flex ${
          collapsed ? "w-[76px]" : "w-64"
        }`}
      >
        <div className={`flex h-[72px] items-center border-b border-stone-200/80 dark:border-stone-800 ${collapsed ? "justify-center" : "px-6"}`}>
          <Link href="/" aria-label="Cleanova, ke beranda" className="text-plum dark:text-lavender">
            {collapsed ? (
              <span className="grid h-10 w-10 place-items-center rounded-full bg-lavender-soft text-sm font-semibold dark:bg-stone-800">C</span>
            ) : (
              <Wordmark className="text-[15px]" suffix="Circle" />
            )}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Lebarkan sidebar" : "Ciutkan sidebar"}
          className="absolute -right-3.5 top-[58px] z-30 grid h-7 w-7 place-items-center rounded-full border border-stone-200 bg-white text-stone-500 shadow-sm hover:text-plum dark:border-stone-700 dark:bg-stone-800"
        >
          <svg className={`h-3.5 w-3.5 transition-transform ${collapsed ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <nav aria-label="Menu komunitas" className="flex-1 space-y-1 overflow-y-auto px-3 py-6">
          {NAV_GROUPS.map((group, gi) => (
            <div key={group.title} className={gi > 0 ? "pt-5" : ""}>
          {!collapsed && <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-400">{group.title}</p>}
          {collapsed && gi > 0 && <div className="mb-4 border-t border-stone-200 dark:border-stone-800" />}
          {group.links.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                title={collapsed ? link.label : undefined}
                aria-current={active ? "page" : undefined}
                className={`flex items-center rounded-xl py-2.5 text-sm font-medium transition-colors ${collapsed ? "justify-center" : "gap-3 px-3"} ${
                  active
                    ? "bg-ink text-white dark:bg-white dark:text-ink"
                    : "text-stone-600 hover:bg-stone-100 hover:text-ink dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-white"
                }`}
              >
                <Icon d={link.icon} />
                {!collapsed && link.label}
              </Link>
            );
          })}
            </div>
          ))}

          {!collapsed && <p className="px-3 pb-2 pt-6 text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-400">Lainnya</p>}
          {collapsed && <div className="my-4 border-t border-stone-200 dark:border-stone-800" />}
          <Link
            href="/shop"
            title={collapsed ? "Toko" : undefined}
            className={`flex items-center rounded-xl py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-100 hover:text-ink dark:text-stone-300 dark:hover:bg-stone-800 ${collapsed ? "justify-center" : "gap-3 px-3"}`}
          >
            <Icon d={SHOP_ICON} />
            {!collapsed && "Toko Cleanova"}
          </Link>
          {isAdmin && (
            <Link
              href="/admin"
              title={collapsed ? "Admin Panel" : undefined}
              className={`flex items-center rounded-xl py-2.5 text-sm font-medium text-plum hover:bg-lavender-soft dark:text-lavender dark:hover:bg-stone-800 ${collapsed ? "justify-center" : "gap-3 px-3"}`}
            >
              <Icon d={ADMIN_ICON} />
              {!collapsed && "Admin Panel"}
            </Link>
          )}
        </nav>

        <div className="border-t border-stone-200/80 p-3 dark:border-stone-800">
          <Link
            href="/dashboard/profile"
            className={`flex items-center rounded-xl p-2 hover:bg-stone-100 dark:hover:bg-stone-800 ${collapsed ? "justify-center" : "gap-3"}`}
          >
            <Avatar avatar={user?.avatar} size={36} />
            {!collapsed && (
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{user?.name || "Member"}</span>
                <span className="block text-xs text-stone-500 dark:text-stone-400">{isAdmin ? "Admin" : "Member Circle"}</span>
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/" })}
            title={collapsed ? "Keluar" : undefined}
            className={`mt-1 flex w-full items-center rounded-xl py-2.5 text-sm font-medium text-stone-500 hover:bg-rose-50 hover:text-rose-600 dark:text-stone-400 dark:hover:bg-rose-950/40 ${collapsed ? "justify-center" : "gap-3 px-3"}`}
          >
            <Icon d={LOGOUT_ICON} />
            {!collapsed && "Keluar"}
          </button>
        </div>
      </aside>

      <div className="relative z-10 flex h-full min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-mist/85 backdrop-blur-xl dark:border-stone-800 dark:bg-stone-950/85">
          <div className="flex h-16 items-center gap-3 px-4 md:h-[72px] md:px-10">
            <Link href="/dashboard" aria-label="Beranda komunitas" className="text-plum dark:text-lavender md:hidden">
              <Wordmark className="text-[14px]" />
            </Link>

            <form action="/dashboard/videos" role="search" className="ml-auto hidden max-w-md flex-1 md:ml-0 md:block">
              <label className="relative block">
                <span className="sr-only">Cari video</span>
                <svg className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
                <input
                  type="search"
                  name="q"
                  placeholder="Cari video: perak, jam tangan, mutiara…"
                  className="w-full rounded-full border border-stone-200 bg-white py-2.5 pl-11 pr-4 text-sm placeholder:text-stone-400 focus:border-amber-400 focus:outline-none focus:ring-4 focus:ring-amber-200/60 dark:border-stone-700 dark:bg-stone-900 dark:focus:ring-amber-900/40"
                />
              </label>
            </form>

            <div className="ml-auto flex items-center gap-1.5">
              <Link href="/dashboard/videos" aria-label="Cari video" className="grid h-9 w-9 place-items-center rounded-full text-stone-600 hover:bg-stone-200/60 dark:text-stone-300 md:hidden">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
              </Link>
              <Link href="/dashboard/bookmarks" aria-label="Video tersimpan" className="grid h-9 w-9 place-items-center rounded-full text-stone-600 hover:bg-stone-200/60 dark:text-stone-300 md:hidden">
                <Icon d={ICONS.bookmark} />
              </Link>
              {isAdmin && (
                <Link href="/admin" aria-label="Admin Panel" className="grid h-9 w-9 place-items-center rounded-full text-plum hover:bg-lavender-soft dark:text-lavender md:hidden">
                  <Icon d={ADMIN_ICON} />
                </Link>
              )}
              <NotificationBell />
              <Link href="/shop" className="hidden items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-plum transition-colors dark:bg-white dark:text-ink lg:inline-flex">
                <Icon d={SHOP_ICON} className="h-4 w-4" />
                Toko
              </Link>
              <Link href="/dashboard/profile" aria-label="Profil saya" className="ml-1">
                <Avatar avatar={user?.avatar} size={38} />
              </Link>
            </div>
          </div>
        </header>

        <main className="w-full flex-1 overflow-y-auto scroll-smooth px-4 pb-28 pt-6 md:px-10 md:pb-12 md:pt-8">{children}</main>

        {/* Bottom nav mobile */}
        <nav aria-label="Menu komunitas" className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200/80 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-stone-800 dark:bg-stone-900/90 md:hidden">
          <div className="flex justify-around px-1">
            {MOBILE_NAV.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-w-0 flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${active ? "text-plum dark:text-lavender" : "text-stone-500 dark:text-stone-400"}`}
                >
                  <span className={`grid h-8 w-12 place-items-center rounded-full transition-colors ${active ? "bg-lavender-soft dark:bg-stone-800" : ""}`}>
                    <Icon d={link.icon} />
                  </span>
                  <span className="truncate">{link.short ?? link.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
