"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import Wordmark from "../../../components/Wordmark";
import { ICONS, NAV, NAV_GROUPS, isActivePath, type NavItem } from "./nav-items";

type SessionUser = { name?: string | null; role?: string; avatar?: string | null };

export function NavIcon({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg className={`${className} flex-shrink-0`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}

export function Avatar({ avatar, size = 40, className = "" }: { avatar?: string | null; size?: number; className?: string }) {
  return (
    <span className={`relative block flex-shrink-0 overflow-hidden rounded-full bg-lavender-soft ring-2 ring-white ${className}`} style={{ width: size, height: size }}>
      {avatar ? (
        <Image src={`/avatar/${avatar}`} alt="Profil" fill sizes={`${size}px`} className="object-contain p-0.5" />
      ) : (
        <span className="absolute inset-0 grid place-items-center text-plum">
          <NavIcon d={ICONS.user} className="h-1/2 w-1/2" />
        </span>
      )}
    </span>
  );
}

/** Titik hijau berdenyut untuk fitur "live". */
function LiveDot({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-flex h-2 w-2 ${className}`}>
      <span className="relative inline-flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white" />
      </span>
    </span>
  );
}

function useNavState() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const user = session?.user as SessionUser | undefined;
  return { pathname, user, isAdmin: user?.role === "ADMIN", isActive: (href: string) => isActivePath(pathname, href) };
}

/* ================================ Desktop ================================ */

function SideLink({ item, active, collapsed }: { item: NavItem; active: boolean; collapsed: boolean }) {
  const [bg, , fg] = item.tone;
  return (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      className={`group relative flex items-center rounded-2xl py-1.5 text-sm font-medium transition-all duration-200 ${collapsed ? "justify-center px-1.5" : "gap-3 pl-1.5 pr-3"} ${
        active
          ? "bg-gradient-to-r from-plum to-[#6b46aa] text-white shadow-[0_12px_22px_-14px_rgba(74,42,122,0.95)]"
          : "text-stone-600 hover:bg-mist hover:text-ink"
      }`}
    >
      <span
        className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-105"
        style={active ? { background: "rgba(255,255,255,0.16)", color: "#fff" } : { background: bg, color: fg }}
      >
        <NavIcon d={item.icon} className="h-[18px] w-[18px]" />
      </span>
      {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
      {item.badge === "live" &&
        (collapsed ? (
          <LiveDot className="absolute right-1.5 top-1.5" />
        ) : (
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider ${active ? "bg-white/15 text-white" : "bg-emerald-50 text-emerald-700"}`}>
            <LiveDot />
            Live
          </span>
        ))}
      {active && !collapsed && !item.badge && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#f0d48c]" />}
    </Link>
  );
}

export function DesktopSidebar() {
  const { user, isAdmin, isActive } = useNavState();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside className={`relative z-20 hidden flex-col border-r border-stone-200/80 bg-white transition-[width] duration-300 md:flex ${collapsed ? "w-[76px]" : "w-[17rem]"}`}>
      <div className={`flex h-[72px] items-center border-b border-stone-200/80 ${collapsed ? "justify-center" : "px-6"}`}>
        <Link href="/" aria-label="Cleanova, ke beranda" className="text-plum">
          {collapsed ? (
            <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-plum to-plum-deep font-serif text-lg italic text-[#f0d48c]">C</span>
          ) : (
            <Wordmark className="text-[15px]" suffix="Circle" />
          )}
        </Link>
      </div>

      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-label={collapsed ? "Lebarkan sidebar" : "Ciutkan sidebar"}
        className="absolute -right-3.5 top-[58px] z-30 grid h-7 w-7 place-items-center rounded-full border border-stone-200 bg-white text-stone-500 shadow-sm hover:text-plum"
      >
        <svg className={`h-3.5 w-3.5 transition-transform ${collapsed ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <nav aria-label="Menu komunitas" className="flex-1 overflow-y-auto px-3 py-5 [scrollbar-width:thin]">
        {NAV_GROUPS.map((group, gi) => (
          <div key={group.title} className={gi > 0 ? "pt-5" : ""}>
            {collapsed ? (
              gi > 0 && <div className="mx-3 mb-4 border-t border-stone-200" />
            ) : (
              <p className="flex items-center gap-2 px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400">
                {group.title}
                <span aria-hidden="true" className="h-px flex-1 bg-stone-100" />
              </p>
            )}
            <ul className="space-y-1">
              {group.links.map((item) => (
                <li key={item.href}>
                  <SideLink item={item} active={isActive(item.href)} collapsed={collapsed} />
                </li>
              ))}
            </ul>
          </div>
        ))}

        {collapsed ? (
          <>
            <div className="mx-3 my-4 border-t border-stone-200" />
            <SideLink item={NAV.shop} active={false} collapsed />
          </>
        ) : (
          <Link href={NAV.shop.href} className="group relative mt-6 block overflow-hidden rounded-[1.25rem] bg-plum-deep p-4 text-white">
            <Image src="/media/hero-product.jpg" alt="" fill sizes="240px" className="object-cover opacity-50 transition-transform duration-700 group-hover:scale-105" />
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#1b0d30] via-[#1b0d30]/70 to-[#1b0d30]/10" />
            <span className="relative block text-[10px] font-bold uppercase tracking-[0.2em] text-[#f0d48c]">Toko Cleanova</span>
            <span className="relative mt-1 block text-sm font-semibold leading-snug">Refill cairan &amp; perlengkapan rawat</span>
            <span className="relative mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink transition-colors group-hover:bg-[#f0d48c]">
              <NavIcon d={ICONS.shop} className="h-3.5 w-3.5" />
              Belanja
            </span>
          </Link>
        )}

        {isAdmin && (
          <Link
            href="/admin"
            title={collapsed ? "Admin Panel" : undefined}
            className={`mt-3 flex items-center rounded-2xl py-2 text-sm font-semibold text-plum hover:bg-lavender-soft ${collapsed ? "justify-center" : "gap-3 px-3"}`}
          >
            <NavIcon d={ICONS.admin} />
            {!collapsed && "Admin Panel"}
          </Link>
        )}
      </nav>

      <div className="border-t border-stone-200/80 p-3">
        <div className={`flex items-center rounded-2xl ${collapsed ? "flex-col gap-2" : "gap-1 bg-mist p-1.5"}`}>
          <Link href="/dashboard/profile" title={collapsed ? "Profil" : undefined} className={`flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 hover:bg-white ${collapsed ? "justify-center" : ""}`}>
            <Avatar avatar={user?.avatar} size={36} />
            {!collapsed && (
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{user?.name || "Member"}</span>
                <span className="block text-[11px] text-stone-500">{isAdmin ? "Admin" : "Member Circle"} · Profil</span>
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/" })}
            title="Keluar"
            aria-label="Keluar"
            className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl text-stone-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
          >
            <NavIcon d={ICONS.logout} className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </aside>
  );
}

/* ================================= Mobile ================================= */

const BAR_LEFT = [NAV.home, NAV.video];
const BAR_RIGHT = [NAV.lemari];
const BAR_HREFS = [NAV.home, NAV.video, NAV.cek, NAV.lemari].map((l) => l.href);

function BarTab({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link href={item.href} aria-current={active ? "page" : undefined} className="flex min-w-0 flex-1 flex-col items-center gap-1 pb-2 pt-2.5">
      <span className={`grid h-8 w-12 place-items-center rounded-full transition-all duration-300 ${active ? "bg-plum text-white shadow-[0_8px_14px_-8px_rgba(74,42,122,0.9)]" : "text-stone-500"}`}>
        <NavIcon d={item.icon} className="h-[21px] w-[21px]" />
      </span>
      <span className={`truncate text-[10.5px] font-semibold ${active ? "text-plum" : "text-stone-500"}`}>{item.short ?? item.label}</span>
    </Link>
  );
}

function SheetTile({ item, active, onPick }: { item: NavItem; active: boolean; onPick: () => void }) {
  const [bg, bg2, fg] = item.tone;
  return (
    <Link href={item.href} onClick={onPick} aria-current={active ? "page" : undefined} className="group flex flex-col items-center gap-1.5 rounded-2xl px-1 py-2 text-center active:bg-white">
      <span
        className={`relative grid h-[3.4rem] w-[3.4rem] place-items-center rounded-[1.15rem] shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_8px_16px_-12px_rgba(42,23,72,0.6)] transition-transform group-active:scale-95 ${active ? "ring-2 ring-plum ring-offset-2 ring-offset-mist" : ""}`}
        style={{ background: `linear-gradient(150deg, ${bg} 10%, ${bg2})`, color: fg }}
      >
        <NavIcon d={item.icon} className="h-6 w-6" />
        {item.badge === "live" && <LiveDot className="absolute right-1.5 top-1.5" />}
      </span>
      <span className={`text-[11.5px] font-semibold leading-tight ${active ? "text-plum" : "text-ink"}`}>{item.short ?? item.label}</span>
    </Link>
  );
}

export function MobileNav() {
  const { pathname, user, isAdmin, isActive } = useNavState();
  const sheet = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  // Tutup menu saat pindah halaman (termasuk tombol kembali).
  useEffect(() => {
    sheet.current?.close();
  }, [pathname]);

  const close = () => sheet.current?.close();
  const inMenu = !BAR_HREFS.some((h) => isActivePath(pathname, h));
  const cekActive = isActive(NAV.cek.href);

  return (
    <>
      <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] md:hidden">
        <div className="relative mx-auto flex max-w-md items-stretch rounded-[1.75rem] border border-white bg-white/92 px-1 shadow-[0_18px_40px_-16px_rgba(42,23,72,0.55)] ring-1 ring-plum/5 backdrop-blur-xl">
          {BAR_LEFT.map((item) => (
            <BarTab key={item.href} item={item} active={isActive(item.href)} />
          ))}

          {/* Tombol tengah: Cek Kilau */}
          <Link href={NAV.cek.href} aria-current={cekActive ? "page" : undefined} className="flex min-w-0 flex-1 flex-col items-center gap-1 pb-2">
            <span
              className={`-mt-5 grid h-[3.4rem] w-[3.4rem] place-items-center rounded-full text-[#f3dc9f] shadow-[0_14px_24px_-10px_rgba(74,42,122,0.95)] ring-4 ring-white transition-transform active:scale-95 ${cekActive ? "scale-105" : ""}`}
              style={{ background: "radial-gradient(circle at 30% 25%, #9372d0 0%, #4a2a7a 55%, #2a1748 100%)" }}
            >
              <NavIcon d={ICONS.sparkle} className="h-6 w-6" />
            </span>
            <span className={`text-[10.5px] font-semibold ${cekActive ? "text-plum" : "text-stone-500"}`}>Cek Kilau</span>
          </Link>

          {BAR_RIGHT.map((item) => (
            <BarTab key={item.href} item={item} active={isActive(item.href)} />
          ))}

          <button
            type="button"
            onClick={() => {
              sheet.current?.showModal();
              setOpen(true);
            }}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls="menu-lengkap"
            className="flex min-w-0 flex-1 flex-col items-center gap-1 pb-2 pt-2.5"
          >
            <span className={`relative grid h-8 w-12 place-items-center rounded-full transition-all duration-300 ${inMenu ? "bg-plum text-white shadow-[0_8px_14px_-8px_rgba(74,42,122,0.9)]" : "text-stone-500"}`}>
              <NavIcon d={ICONS.grid} className="h-[21px] w-[21px]" />
            </span>
            <span className={`text-[10.5px] font-semibold ${inMenu ? "text-plum" : "text-stone-500"}`}>Menu</span>
          </button>
        </div>
      </nav>

      <dialog
        id="menu-lengkap"
        ref={sheet}
        aria-label="Semua menu Cleanova Circle"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="mx-0 mb-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[2rem] bg-mist p-0 text-ink shadow-[0_-20px_50px_-20px_rgba(42,23,72,0.5)] backdrop:bg-[#1b0d30]/50 backdrop:backdrop-blur-[2px] open:animate-sheet-up backdrop:animate-fade-in md:hidden"
      >
        <div className="px-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-2.5">
          <span aria-hidden="true" className="mx-auto block h-1.5 w-11 rounded-full bg-stone-300" />

          {/* Kartu member */}
          <div className="relative mt-4 flex items-center gap-3 overflow-hidden rounded-[1.5rem] p-3.5 text-white" style={{ background: "radial-gradient(120% 140% at 0% 0%, #6b46aa 0%, #2a1748 70%)" }}>
            <span aria-hidden="true" className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-[#f0d48c]/25 blur-2xl" />
            <Avatar avatar={user?.avatar} size={46} className="ring-white/70" />
            <div className="relative min-w-0 flex-1">
              <p className="truncate font-semibold">{user?.name || "Member"}</p>
              <p className="text-xs text-white/65">{isAdmin ? "Admin" : "Member"} Cleanova Circle</p>
            </div>
            <Link href="/dashboard/profile" onClick={close} className="relative rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/25 active:bg-white/25">
              Profil
            </Link>
            <button type="button" onClick={close} aria-label="Tutup menu" className="relative grid h-8 w-8 place-items-center rounded-full bg-white/10 active:bg-white/25">
              <NavIcon d={ICONS.close} className="h-4 w-4" />
            </button>
          </div>

          {NAV_GROUPS.map((group) => (
            <section key={group.title} className="mt-5" aria-label={group.title}>
              <h2 className="px-1 text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400">{group.title}</h2>
              <ul className="mt-2 grid grid-cols-4 gap-1">
                {group.links.map((item) => (
                  <li key={item.href}>
                    <SheetTile item={item} active={isActive(item.href)} onPick={close} />
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <Link href={NAV.shop.href} onClick={close} className="relative mt-5 flex items-center gap-3 overflow-hidden rounded-[1.5rem] bg-plum-deep p-3 text-white">
            <span className="relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-2xl">
              <Image src="/media/hero-product.jpg" alt="" fill sizes="56px" className="object-cover" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[#f0d48c]">Toko Cleanova</span>
              <span className="block text-sm font-semibold leading-snug">Refill cairan &amp; perlengkapan rawat</span>
            </span>
            <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink">Belanja</span>
          </Link>

          <div className={`mt-3 grid gap-2 ${isAdmin ? "grid-cols-2" : "grid-cols-1"}`}>
            {isAdmin && (
              <Link href="/admin" onClick={close} className="flex items-center justify-center gap-2 rounded-2xl bg-white py-3 text-sm font-semibold text-plum ring-1 ring-stone-200/80">
                <NavIcon d={ICONS.admin} className="h-[18px] w-[18px]" />
                Admin Panel
              </Link>
            )}
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              className="flex items-center justify-center gap-2 rounded-2xl bg-white py-3 text-sm font-semibold text-rose-600 ring-1 ring-stone-200/80"
            >
              <NavIcon d={ICONS.logout} className="h-[18px] w-[18px]" />
              Keluar
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
