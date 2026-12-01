import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "../api/auth/[...nextauth]/route";
import RegisterClient from "./RegisterClient";

export const metadata: Metadata = {
  title: "Daftar gratis · Cleanova Circle",
  description: "Buat akun Cleanova Circle gratis: Cek Kilau, Lemari Perhiasan, Galeri Kilau, video panduan, dan artikel perawatan perhiasan.",
};

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const [{ callbackUrl }, session] = await Promise.all([searchParams, getServerSession(authOptions)]);
  const next = callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/dashboard";
  if (session?.user) redirect(next);
  return <RegisterClient next={next} />;
}
