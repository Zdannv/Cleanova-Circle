declare module "midtrans-client" {
  // Minimal ambient typing untuk SDK midtrans-client.
  // SDK aslinya CommonJS tanpa .d.ts; kita cukup export default with Snap & CoreApi
  // sehingga TypeScript tidak komplain.

  /** Parameter transaksi Snap (lihat dokumentasi Midtrans). */
  type TransactionParams = Record<string, unknown>;

  /** Respons status transaksi Core API — hanya field yang kita pakai yang diketik tegas. */
  type TransactionStatus = {
    order_id?: string;
    status_code?: string;
    transaction_status?: string;
    fraud_status?: string;
    gross_amount?: string;
    payment_type?: string;
    [key: string]: unknown;
  };

  type ClientOptions = {
    isProduction: boolean;
    serverKey: string;
    clientKey?: string;
  };

  class Snap {
    constructor(options: ClientOptions);
    createTransaction(params: TransactionParams): Promise<{ token: string; redirect_url: string }>;
    createTransactionToken(params: TransactionParams): Promise<string>;
    createTransactionRedirectUrl(params: TransactionParams): Promise<string>;
  }

  class CoreApi {
    constructor(options: ClientOptions);
    transaction: {
      notification(payload: Record<string, unknown>): Promise<TransactionStatus>;
      status(orderId: string): Promise<TransactionStatus>;
      cancel(orderId: string): Promise<TransactionStatus>;
      expire(orderId: string): Promise<TransactionStatus>;
    };
  }

  const _default: { Snap: typeof Snap; CoreApi: typeof CoreApi };
  export default _default;
  export { Snap, CoreApi };
}
