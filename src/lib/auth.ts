import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { prisma } from "./prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { escapeHtml, sendMail } from "./mail";
import { fieldErrorsOf, nameSchema, registerSchema } from "./auth-schema";

const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: "Reset šifre – Dvaput",
        text: `Zdravo ${user.name},\n\nKlikni na link da postaviš novu šifru (važi 1h):\n${url}\n\nAko nisi tražio/la reset, ignoriši ovaj mail.`,
        html: `<p>Zdravo ${escapeHtml(user.name)},</p><p>Klikni na dugme da postaviš novu šifru (link važi 1h):</p><p><a href="${escapeHtml(url)}" style="background:#111;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none">Postavi novu šifru</a></p><p style="color:#888">Ako nisi tražio/la reset, ignoriši ovaj mail.</p>`,
      });
    },
  },
  socialProviders: googleEnabled
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        },
      }
    : {},
  account: {
    accountLinking: {
      // Google se smije vezati i za nepotvrđen nalog sa šifrom; šifru tada brišemo (hook ispod)
      requireLocalEmailVerified: false,
    },
  },
  databaseHooks: {
    account: {
      create: {
        // Ako je neko registrovao tuđi email sa šifrom pa vlasnik uđe Googleom, napadačeva šifra ne smije ostati
        after: async (account) => {
          if (account.providerId === "credential") return;
          const user = await prisma.user.findUnique({ where: { id: account.userId }, select: { emailVerified: true } });
          if (user && !user.emailVerified) await prisma.account.deleteMany({ where: { userId: account.userId, providerId: "credential" } });
        },
      },
    },
  },
  user: {
    additionalFields: {
      bio: { type: "string", required: false, input: true },
      city: { type: "string", required: false, input: true },
    },
  },
  // Greške OAuth callbacka (npr. account_not_linked) idu na prijavu s porukom umjesto na /api/auth/error
  onAPIError: { errorURL: "/prijava" },
  hooks: {
    // Registracija prolazi samo s ispravnim poljima (ista pravila kao forma, auth-schema.ts)
    before: createAuthMiddleware(async (ctx) => {
      // Promjena imena preko better-auth API-ja mora poštovati ista pravila
      if (ctx.path === "/update-user" && ctx.body?.name !== undefined) {
        const name = nameSchema.safeParse(ctx.body.name);
        if (!name.success) throw new APIError("BAD_REQUEST", { message: name.error.issues[0].message });
        return;
      }
      if (ctx.path !== "/sign-up/email") return;
      const body = ctx.body ?? {};
      const parsed = registerSchema.safeParse({ ...body, confirm: body.password });
      if (!parsed.success) {
        const errors = fieldErrorsOf(parsed.error);
        throw new APIError("BAD_REQUEST", { message: Object.values(errors)[0], code: "INVALID_FIELDS", errors });
      }
      return { context: { ...ctx, body: { ...body, name: parsed.data.name.replace(/\s+/g, " "), email: parsed.data.email.toLowerCase() } } };
    }),
  },
  plugins: [nextCookies()],
});

export const isGoogleEnabled = googleEnabled;

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function requireUser() {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHORIZED");
  return session.user;
}
