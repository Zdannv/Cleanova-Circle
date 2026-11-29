import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "../api/auth/[...nextauth]/route";
import prisma from "../../lib/prisma";
import AdminShell from "./AdminShell";

export const metadata: Metadata = {
  title: "Admin · Cleanova Circle",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "ADMIN") redirect("/dashboard");

  const pendingGlow = await prisma.glowPost.count({ where: { status: "PENDING" } });
  return (
    <AdminShell adminName={session.user.name || "Admin"} pendingGlow={pendingGlow}>
      {children}
    </AdminShell>
  );
}
