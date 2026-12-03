import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canResendLoginCode, checkLoginCode, sendLoginCode } from "@/lib/login-code";

let user: User;
const sessions: string[] = [];

async function newSession() {
  const s = await prisma.session.create({
    data: { id: randomUUID(), token: randomUUID(), userId: user.id, expiresAt: new Date(Date.now() + 864e5), pendingVerification: true },
  });
  sessions.push(s.id);
  return s.id;
}

/** Bez SMTP-a mail ide u console.log — odatle čitamo kod */
async function sendAndCapture(sessionId: string) {
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  expect(await sendLoginCode(sessionId, user.id)).toBe(true);
  const code = String(log.mock.calls.at(-1)?.[0]).match(/kod je (\d{6})|: (\d{6})/)?.slice(1).find(Boolean);
  log.mockRestore();
  expect(code).toMatch(/^\d{6}$/);
  return code!;
}

beforeAll(async () => {
  user = await prisma.user.findUniqueOrThrow({ where: { email: "demo@dvaput.ba" } });
});
afterEach(() => vi.restoreAllMocks());
afterAll(async () => {
  await prisma.verification.deleteMany({ where: { identifier: { in: sessions.map((id) => `login-code:${id}`) } } });
  await prisma.session.deleteMany({ where: { id: { in: sessions } } });
  await prisma.$disconnect();
});

describe("kod za potvrdu prijave", () => {
  it("tačan kod potvrđuje sesiju i briše kod", async () => {
    const sid = await newSession();
    const code = await sendAndCapture(sid);
    expect(await checkLoginCode(sid, code)).toBe("ok");
    expect((await prisma.session.findUnique({ where: { id: sid } }))?.pendingVerification).toBe(false);
    expect(await checkLoginCode(sid, code)).toBe("expired");
  });

  it("nakon 5 pogrešnih pokušaja ni tačan kod ne prolazi", async () => {
    const sid = await newSession();
    const code = await sendAndCapture(sid);
    const wrong = code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 4; i++) expect(await checkLoginCode(sid, wrong)).toBe("wrong");
    expect(await checkLoginCode(sid, wrong)).toBe("expired");
    expect(await checkLoginCode(sid, code)).toBe("expired");
  });

  it("odbija kod koji nije 6 cifara bez pada", async () => {
    const sid = await newSession();
    await sendAndCapture(sid);
    expect(await checkLoginCode(sid, "12ab")).toBe("wrong");
  });

  it("kod je vezan za sesiju", async () => {
    const a = await newSession();
    const b = await newSession();
    const code = await sendAndCapture(a);
    await sendAndCapture(b);
    expect(await checkLoginCode(b, code)).not.toBe("ok");
  });

  it("ponovno slanje tek nakon minute", async () => {
    const sid = await newSession();
    expect(await canResendLoginCode(sid)).toBe(true);
    await sendAndCapture(sid);
    expect(await canResendLoginCode(sid)).toBe(false);
  });
});
