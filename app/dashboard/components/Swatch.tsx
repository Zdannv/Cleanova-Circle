import Image from "next/image";
import type { JewelryType } from "../../../lib/care";

/** Warna logam tiap jenis — dipakai sebagai latar cadangan & efek cahaya. */
export const SWATCH: Record<JewelryType, string> = {
  perak: "linear-gradient(135deg,#fbfbfd 0%,#b8bcc8 45%,#eef0f5 70%,#9da2ae 100%)",
  emas: "linear-gradient(135deg,#fff3c4 0%,#d9a93d 45%,#f8e08e 70%,#b9862a 100%)",
  lapis: "linear-gradient(135deg,#ffe4d8 0%,#cf8e70 45%,#f6cdb9 70%,#b47358 100%)",
  berlian: "linear-gradient(135deg,#ffffff 0%,#d6e8f7 40%,#a9cbe9 65%,#f4f9ff 100%)",
  mutiara: "radial-gradient(circle at 35% 30%,#ffffff 0%,#f6efe3 40%,#e3d6c1 80%,#cdbfa7 100%)",
  charm: "linear-gradient(135deg,#fbf6fa 0%,#c7b4c9 40%,#f3e4ef 65%,#a28aa8 100%)",
  jam: "linear-gradient(135deg,#dfe3e8 0%,#4c5563 45%,#b9bfc7 70%,#2f3640 100%)",
  stainless: "linear-gradient(135deg,#eef0f3 0%,#8d949f 45%,#d9dde3 70%,#6f7680 100%)",
  imitasi: "linear-gradient(135deg,#f2d6aa 0%,#a8783f 45%,#e2bd86 70%,#8a5f2c 100%)",
};

/** Foto asli tiap jenis (Unsplash, lisensi bebas pakai). */
export const typePhoto = (type: JewelryType) => `/media/types/${type}.jpg`;

/** Foto bulat jenis perhiasan/aksesori. */
export function Swatch({ type, size = 44, className = "" }: { type: JewelryType; size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`relative block flex-shrink-0 overflow-hidden rounded-full ring-1 ring-black/10 ${className}`}
      style={{ width: size, height: size, background: SWATCH[type] }}
    >
      <Image src={typePhoto(type)} alt="" width={size * 2} height={size * 2} sizes={`${size}px`} className="h-full w-full object-cover" />
    </span>
  );
}
