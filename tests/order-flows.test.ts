import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  order: { findMany: vi.fn(), findUnique: vi.fn(), findUniqueOrThrow: vi.fn(), updateMany: vi.fn(), update: vi.fn() },
  sync: vi.fn(),
  remind: vi.fn(),
  statusMail: vi.fn(),
  notify: vi.fn(),
  fetchTracking: vi.fn(),
}));
vi.mock("../lib/prisma", () => ({ default: { order: m.order } }));
vi.mock("../lib/orders", () => ({ syncOrderPaymentStatus: m.sync }));
vi.mock("../lib/mail", () => ({ sendPaymentReminderEmail: m.remind, sendOrderStatusEmail: m.statusMail }));
vi.mock("../lib/notify", () => ({ notify: m.notify }));
vi.mock("../lib/biteship", () => ({ fetchBiteshipTracking: m.fetchTracking }));

import { sendPaymentReminders } from "../lib/payment-reminders";
import { refreshTracking } from "../lib/tracking";

beforeEach(() => {
  vi.resetAllMocks();
  m.order.updateMany.mockResolvedValue({ count: 1 });
});

describe("sendPaymentReminders", () => {
  const order = { id: "o1", userId: "u1", shippingEmail: "a@contoh.id", shippingName: "Ayu", totalAmount: 50000, createdAt: new Date(), OrderItem: [] };

  it("mengirim sekali dan menandai pesanan", async () => {
    m.order.findMany.mockResolvedValue([order]);
    m.sync.mockResolvedValue({ ok: false, status: "PENDING" });
    m.remind.mockResolvedValue({ success: true });
    expect(await sendPaymentReminders()).toEqual({ candidates: 1, sent: 1, failed: 0 });
    expect(m.order.updateMany.mock.calls[0][0].where).toMatchObject({ id: "o1", status: "PENDING", paymentRemindedAt: null });
    expect(m.notify).toHaveBeenCalledOnce();
  });
  it("tidak menagih pesanan yang ternyata sudah dibayar", async () => {
    m.order.findMany.mockResolvedValue([order]);
    m.sync.mockResolvedValue({ ok: true, status: "PACKED", changed: true });
    expect(await sendPaymentReminders()).toMatchObject({ sent: 0, failed: 0 });
    expect(m.remind).not.toHaveBeenCalled();
  });
  it("melepas tanda bila email gagal, supaya dicoba lagi", async () => {
    m.order.findMany.mockResolvedValue([order]);
    m.sync.mockResolvedValue({ ok: false, status: "PENDING" });
    m.remind.mockResolvedValue({ success: false });
    expect(await sendPaymentReminders()).toMatchObject({ sent: 0, failed: 1 });
    expect(m.order.update).toHaveBeenCalledWith({ where: { id: "o1" }, data: { paymentRemindedAt: null } });
    expect(m.notify).not.toHaveBeenCalled();
  });
});

describe("refreshTracking", () => {
  const shipped = { status: "SHIPPED", createdAt: new Date("2026-12-01T00:00:00Z"), courier: "jne", trackingNumber: "JNE1", biteshipTrackingId: null };
  const delivered = { status: "delivered", history: [{ status: "delivered", updated_at: "2026-12-03T10:00:00+07:00", note: "Diterima" }] };

  it("menyelesaikan pesanan begitu paket diterima", async () => {
    m.order.findUnique.mockResolvedValue(shipped);
    m.order.findUniqueOrThrow.mockResolvedValue({ userId: "u1", shippingEmail: "a@contoh.id", shippingName: "Ayu", trackingNumber: "JNE1", courier: "jne" });
    m.fetchTracking.mockResolvedValue({ success: true, data: delivered });
    expect(await refreshTracking("o1", 0)).toEqual({ checked: true, completed: true });
    const last = m.order.updateMany.mock.calls.at(-1)![0];
    expect(last.where).toEqual({ id: "o1", status: "SHIPPED" });
    expect(last.data).toEqual({ status: "COMPLETED", completedAt: new Date("2026-12-03T03:00:00Z") });
    expect(m.statusMail).toHaveBeenCalledOnce();
  });
  it("tidak memanggil Biteship bila baru saja dicek", async () => {
    m.order.findUnique.mockResolvedValue(shipped);
    m.order.updateMany.mockResolvedValue({ count: 0 });
    expect(await refreshTracking("o1", 1000)).toEqual({ checked: false, completed: false });
    expect(m.fetchTracking).not.toHaveBeenCalled();
  });
  it("melewati kurir flat dan pesanan yang belum dikirim", async () => {
    m.order.findUnique.mockResolvedValueOnce({ ...shipped, courier: "flat" }).mockResolvedValueOnce({ ...shipped, status: "PACKED" });
    expect((await refreshTracking("o1", 0)).checked).toBe(false);
    expect((await refreshTracking("o1", 0)).checked).toBe(false);
    expect(m.order.updateMany).not.toHaveBeenCalled();
  });
  it("kegagalan Biteship tidak mengubah status pesanan", async () => {
    m.order.findUnique.mockResolvedValue(shipped);
    m.fetchTracking.mockResolvedValue({ success: false, error: "saldo habis" });
    expect(await refreshTracking("o1", 0)).toEqual({ checked: true, completed: false, error: "saldo habis" });
    expect(m.order.updateMany).toHaveBeenCalledTimes(1);
  });
});
