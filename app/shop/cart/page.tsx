import { getServerSession } from "next-auth";
import { authOptions } from "../../api/auth/[...nextauth]/route";
import prisma from "../../../lib/prisma";
import CartClient from "./CartClient";
import { autoVoucherInfo } from "../../../lib/voucher";

export const metadata = {
  title: "Keranjang — Cleanova Shop",
};

export default async function CartPage() {
  const session = await getServerSession(authOptions);

  let defaultName = "";
  let defaultPhone = "";
  let defaultEmail = "";
  if (session?.user?.id) {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { name: true, phone: true, email: true },
    });
    defaultName = user?.name || "";
    defaultPhone = user?.phone || "";
    defaultEmail = user?.email || "";
  }

  const promo = await autoVoucherInfo(session?.user?.id ?? null);

  return (
    <CartClient
      isAuthenticated={!!session?.user?.id}
      hasAutoVoucher={promo.hasAuto}
      memberPerk={promo.memberPerk}
      defaultName={defaultName}
      defaultPhone={defaultPhone}
      defaultEmail={defaultEmail}
    />
  );
}
