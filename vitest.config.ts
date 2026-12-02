import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    // Nilai palsu khusus tes — tidak pernah dipakai di luar Vitest.
    env: {
      NEXTAUTH_SECRET: "test-secret-only-for-vitest",
      NEXTAUTH_URL: "https://www.cleanova.id",
      NEXT_PUBLIC_SUPABASE_URL: "https://contoh.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "kunci-palsu",
      MIDTRANS_SERVER_KEY: "kunci-palsu",
      MIDTRANS_CLIENT_KEY: "kunci-palsu",
    },
  },
});
