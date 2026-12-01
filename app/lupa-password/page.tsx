import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "../api/auth/[...nextauth]/route";
import AuthShell from "../../components/AuthShell";
import ForgotForm from "./ForgotForm";

export const metadata: Metadata = { title: "Lupa password · Cleanova Circle", robots: { index: false } };

export default async function ForgotPasswordPage() {
  const session = await getServerSession(authOptions);
  if (session?.user) redirect("/dashboard/profile");

  return (
    <AuthShell title="Lupa" accent="password?" subtitle="Masukkan email akunmu. Kami kirim link untuk membuat password baru.">
      <ForgotForm />
    </AuthShell>
  );
}
