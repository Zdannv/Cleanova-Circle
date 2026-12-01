import { Suspense } from "react";
import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "../api/auth/[...nextauth]/route";
import { safeNextPath } from "../../lib/sign";
import LoginClient from "./LoginClient";

export const metadata: Metadata = { title: "Masuk · Cleanova Circle" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const [{ callbackUrl }, session] = await Promise.all([searchParams, getServerSession(authOptions)]);
  const next = safeNextPath(callbackUrl);
  if (session?.user) redirect(next);

  return (
    <Suspense fallback={<div className="min-h-screen bg-mist dark:bg-stone-950" />}>
      <LoginClient next={next} />
    </Suspense>
  );
}
