import { Suspense } from "react";
import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "../api/auth/[...nextauth]/route";
import LoginClient from "./LoginClient";

export const metadata: Metadata = { title: "Masuk · Cleanova Circle" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const [{ callbackUrl }, session] = await Promise.all([searchParams, getServerSession(authOptions)]);
  if (session?.user) redirect(callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/dashboard");

  return (
    <Suspense fallback={<div className="min-h-screen bg-mist dark:bg-stone-950" />}>
      <LoginClient />
    </Suspense>
  );
}
