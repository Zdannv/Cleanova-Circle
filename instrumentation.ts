import type { Instrumentation } from "next";

/** Setiap error server yang tidak tertangani (halaman, route handler, server action) dilaporkan ke email admin. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reportError } = await import("./lib/error-report");
  await reportError(`${context.routeType} ${context.routePath}`, err, {
    // Query string dibuang: bisa berisi token pesanan / reset password.
    path: request.path.split("?")[0],
    method: request.method,
  });
};
