import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "../api/auth/[...nextauth]/route";
import AdminShell from "./AdminShell";

export const metadata: Metadata = {
  title: "Admin · Cleanova Circle",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "ADMIN") redirect("/dashboard");

  return <AdminShell adminName={session.user.name || "Admin"}>{children}</AdminShell>;
}
