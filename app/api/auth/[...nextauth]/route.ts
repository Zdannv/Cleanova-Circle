import NextAuth, { type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import prisma from "../../../../lib/prisma";
import { clearRateLimit, clientIp, hitRateLimit, waitText } from "../../../../lib/rate-limit";

const INVALID = "Email/nomor HP atau password salah.";
const ROLE_REFRESH_MS = 5 * 60 * 1000;

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Email / Nomor HP",
      credentials: {
        phone: { label: "Email atau nomor HP", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        const identifier = credentials?.phone?.trim() ?? "";
        const password = credentials?.password ?? "";
        if (!identifier || !password) throw new Error("Isi email/nomor HP dan password.");

        const isEmail = identifier.includes("@");
        const idKey = isEmail ? identifier.toLowerCase() : identifier;

        // Batasi tebak-tebakan password: per akun & per IP.
        const ip = clientIp(req?.headers);
        const [perId, perIp] = await Promise.all([
          hitRateLimit(`login:id:${idKey}`, 8, 15 * 60 * 1000),
          hitRateLimit(`login:ip:${ip}`, 40, 15 * 60 * 1000),
        ]);
        if (!perId.ok || !perIp.ok) {
          throw new Error(`Terlalu banyak percobaan. Coba lagi dalam ${waitText(Math.max(perId.retryAfterSec, perIp.retryAfterSec))}.`);
        }

        const user = await prisma.user.findUnique({
          where: isEmail ? { email: idKey } : { phone: idKey },
        });

        // Akun tanpa password (atau belum di-hash) tidak bisa masuk — pakai "Lupa password".
        const valid = !!user?.password && /^\$2[aby]\$/.test(user.password) && (await bcrypt.compare(password, user.password));
        if (!user || !valid) throw new Error(INVALID);

        await clearRateLimit(`login:id:${idKey}`);
        return { id: user.id, name: user.name, email: user.email, role: user.role, avatar: user.avatar };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.name = user.name;
        token.avatar = user.avatar ?? null;
        token.checkedAt = Date.now();
      } else if (Date.now() - (token.checkedAt ?? 0) > ROLE_REFRESH_MS) {
        // Segarkan role berkala supaya admin yang dicabut aksesnya tidak tetap jadi admin sampai sesi habis.
        const fresh = await prisma.user.findUnique({ where: { id: token.id }, select: { role: true } }).catch(() => undefined);
        if (fresh !== undefined) token.role = fresh?.role ?? "USER";
        token.checkedAt = Date.now();
      }
      if (trigger === "update" && session) {
        if (session.avatar) token.avatar = session.avatar;
        if (session.name) token.name = session.name;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.role = token.role;
        session.user.avatar = token.avatar ?? null;
      }
      return session;
    },
  },
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
  // Tidak ada kunci cadangan: NEXTAUTH_SECRET wajib diatur (lokal di .env, produksi di Vercel).
  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
