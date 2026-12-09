"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import Wordmark from "../../components/Wordmark";
import NotificationBell from "./components/NotificationBell";
import { Avatar, DesktopSidebar, MobileNav, NavIcon } from "./components/Navigation";
import { ICONS } from "./components/nav-items";

const SEARCH_ICON = "m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const user = session?.user as { avatar?: string | null } | undefined;

  return (
    <div className="flex h-screen overflow-hidden bg-mist font-sans text-ink">
      <DesktopSidebar />

      <div className="relative z-10 flex h-full min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-mist/85 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 px-4 md:h-[72px] md:px-10">
            <Link href="/dashboard" aria-label="Beranda komunitas" className="text-plum md:hidden">
              <Wordmark className="text-[14px]" suffix="Circle" />
            </Link>

            <form action="/dashboard/videos" role="search" className="ml-auto hidden max-w-md flex-1 md:ml-0 md:block">
              <label className="relative block">
                <span className="sr-only">Cari video</span>
                <NavIcon d={SEARCH_ICON} className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="search"
                  name="q"
                  placeholder="Cari video: perak, jam tangan, mutiara…"
                  className="w-full rounded-full border border-stone-200 bg-white py-2.5 pl-11 pr-4 text-sm placeholder:text-stone-400 focus:border-amber-400 focus:outline-none focus:ring-4 focus:ring-amber-200/60"
                />
              </label>
            </form>

            <div className="ml-auto flex items-center gap-1.5">
              <Link href="/dashboard/videos" aria-label="Cari video" className="grid h-9 w-9 place-items-center rounded-full text-stone-600 hover:bg-stone-200/60 md:hidden">
                <NavIcon d={SEARCH_ICON} />
              </Link>
              <NotificationBell />
              <Link href="/shop" className="hidden items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-plum lg:inline-flex">
                <NavIcon d={ICONS.shop} className="h-4 w-4" />
                Toko
              </Link>
              <Link href="/dashboard/profile" aria-label="Profil saya" className="ml-1">
                <Avatar avatar={user?.avatar} size={38} />
              </Link>
            </div>
          </div>
        </header>

        <main className="w-full flex-1 overflow-y-auto scroll-smooth px-4 pb-32 pt-6 md:px-10 md:pb-12 md:pt-8">{children}</main>

        <MobileNav />
      </div>
    </div>
  );
}
