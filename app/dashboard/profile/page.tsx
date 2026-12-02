import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import { redirect } from "next/navigation";
import ProfileClient from "./ProfileClient";
import { userBadges } from "../../../lib/badges";

export const metadata: Metadata = { title: "Profil · Cleanova Circle", robots: { index: false } };

export default async function ProfilePage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  // Pilih kolom secara eksplisit — hash password tidak boleh ikut terkirim ke browser.
  const [user, orderCount, badges] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, name: true, phone: true, email: true, avatar: true, role: true, acceptsMarketing: true, password: true, emailVerifiedAt: true },
    }),
    prisma.order.count({ where: { userId: session.user.id } }),
    userBadges(session.user.id),
  ]);

  if (!user) {
    redirect("/login");
  }

  const avatars = Array.from({ length: 12 }, (_, i) => `${i + 1}.png`);
  const { password, role, emailVerifiedAt, ...safe } = user;

  return <ProfileClient user={{ ...safe, hasPassword: !!password, emailVerified: !!emailVerifiedAt }} avatars={avatars} isAdmin={role === "ADMIN"} orderCount={orderCount} badges={badges} />;
}
