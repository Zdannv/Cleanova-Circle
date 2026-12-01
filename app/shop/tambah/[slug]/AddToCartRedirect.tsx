"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useCart } from "../../CartContext";

type Line = { productId: string; name: string; price: number; imageUrl: string; stock: number; weight: number; quantity: number };

export default function AddToCartRedirect({ line }: { line: Line }) {
  const { add, items, isHydrated } = useCart();
  const router = useRouter();
  const done = useRef(false);

  useEffect(() => {
    // Tunggu keranjang dimuat dari localStorage dulu supaya isinya tidak tertimpa.
    if (!isHydrated || done.current) return;
    done.current = true;
    const inCart = items.find((i) => i.productId === line.productId)?.quantity ?? 0;
    const room = Math.max(0, line.stock - inCart);
    if (room > 0) {
      add({ ...line, quantity: Math.min(line.quantity, room) });
      toast.success("Ditambahkan ke keranjang", { description: line.name });
    } else {
      toast.info("Produk ini sudah ada di keranjangmu.");
    }
    router.replace("/shop/cart");
  }, [isHydrated, items, add, line, router]);

  return (
    <div className="grid min-h-[50vh] place-items-center px-4" aria-live="polite">
      <div className="flex items-center gap-3 text-sm text-stone-500">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-stone-300 border-t-plum" aria-hidden="true" />
        Menambahkan {line.name} ke keranjang…
      </div>
    </div>
  );
}
