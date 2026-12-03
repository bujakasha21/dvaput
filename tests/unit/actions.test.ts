import "../support/actions";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { RedirectError, session } from "../support/actions";
import { addComment, addReview, deleteComment, sendMessage, startConversation } from "@/app/actions/social";
import { deleteListing, saveListing, setListingStatus, toggleLike } from "@/app/actions/listings";

let ana: User, marko: User, lejla: User;
const created: string[] = [];

const as = (u: User | null) => (session.current = u && { user: { id: u.id, name: u.name, email: u.email } });

async function newListing(sellerId: string) {
  const l = await prisma.listing.create({
    data: { title: "Test oglas", description: "Opis testnog oglasa", price: 10, category: "TOPS", gender: "UNISEX", condition: "GOOD", sellerId },
  });
  created.push(l.id);
  return l;
}

function listingForm(title = "Novi test oglas") {
  const fd = new FormData();
  Object.entries({ title, description: "Opis koji je dovoljno dug", price: "25", category: "TOPS", condition: "NEW" }).forEach(([k, v]) => fd.append(k, v));
  fd.append("images", "https://images.unsplash.com/photo-1?w=1");
  return fd;
}

beforeAll(async () => {
  [ana, marko, lejla] = await Promise.all(["ana@demo.ba", "marko@demo.ba", "lejla@demo.ba"].map((email) => prisma.user.findUniqueOrThrow({ where: { email } })));
});
beforeEach(() => as(null));
afterAll(async () => {
  await prisma.listing.deleteMany({ where: { id: { in: created } } });
  await prisma.listing.deleteMany({ where: { title: { startsWith: "Novi test oglas" } } });
  await prisma.$disconnect();
});

describe("oglasi", () => {
  it("neprijavljen korisnik ide na prijavu", async () => {
    await expect(saveListing(null, undefined, listingForm())).rejects.toThrow(RedirectError);
  });

  it("kreira oglas i preusmjerava na njega", async () => {
    as(ana);
    const err = await saveListing(null, undefined, listingForm()).catch((e) => e);
    expect(err).toBeInstanceOf(RedirectError);
    expect(err.url).toMatch(/^\/oglasi\/\w+\?saved=1$/);
  });

  it("tuđi oglas se ne može urediti, obrisati ni mijenjati status", async () => {
    const l = await newListing(ana.id);
    as(marko);
    expect(await saveListing(l.id, undefined, listingForm())).toEqual({ message: "Nemaš pravo uređivati ovaj oglas." });
    await expect(deleteListing(l.id)).rejects.toThrow("FORBIDDEN");
    await expect(setListingStatus(l.id, "SOLD")).rejects.toThrow("FORBIDDEN");
    expect(await prisma.listing.findUnique({ where: { id: l.id } })).toMatchObject({ status: "ACTIVE", title: "Test oglas" });
  });

  it("kupac pri prodaji mora biti neko ko je pisao o oglasu", async () => {
    const l = await newListing(ana.id);
    as(ana);
    await expect(setListingStatus(l.id, "SOLD", lejla.id)).rejects.toThrow();
    expect((await prisma.listing.findUnique({ where: { id: l.id } }))?.buyerId).toBeNull();

    await prisma.conversation.create({ data: { listingId: l.id, buyerId: marko.id, sellerId: ana.id, messages: { create: { senderId: marko.id, body: "Uzimam" } } } });
    await setListingStatus(l.id, "SOLD", marko.id);
    expect(await prisma.listing.findUnique({ where: { id: l.id } })).toMatchObject({ status: "SOLD", buyerId: marko.id });
  });

  it("lajk se pali i gasi", async () => {
    const l = await newListing(ana.id);
    as(marko);
    expect(await toggleLike(l.id)).toEqual({ liked: true });
    expect(await toggleLike(l.id)).toEqual({ liked: false });
    as(null);
    expect(await toggleLike(l.id)).toEqual({ error: "auth" });
  });

  it("lajk na nepostojeći oglas vraća grešku umjesto pada", async () => {
    as(marko);
    expect(await toggleLike("ne-postoji")).toEqual({ error: "not_found" });
  });
});

describe("komentari", () => {
  it("validira dužinu i briše ga samo autor ili vlasnik oglasa", async () => {
    const l = await newListing(ana.id);
    as(marko);
    expect(await addComment(l.id, " a ")).toEqual({ error: "Komentar je prekratak." });
    expect(await addComment(l.id, "x".repeat(501))).toEqual({ error: "Najviše 500 znakova." });
    expect(await addComment(l.id, "Da li je dostupno?")).toEqual({});
    const c = await prisma.comment.findFirstOrThrow({ where: { listingId: l.id } });

    as(lejla);
    await deleteComment(c.id);
    expect(await prisma.comment.count({ where: { id: c.id } })).toBe(1);

    as(ana);
    await deleteComment(c.id);
    expect(await prisma.comment.count({ where: { id: c.id } })).toBe(0);
  });

  it("komentar na nepostojeći oglas vraća grešku umjesto pada", async () => {
    as(marko);
    expect(await addComment("ne-postoji", "Halo halo")).toEqual({ error: "Oglas ne postoji." });
  });
});

describe("chat i dojmovi", () => {
  it("prodavac ne može otvoriti razgovor sam sa sobom; kupac dobija isti razgovor", async () => {
    const l = await newListing(ana.id);
    as(ana);
    await expect(startConversation(l.id)).rejects.toMatchObject({ url: "/poruke" });

    as(marko);
    const first = await startConversation(l.id).catch((e) => e.url);
    const second = await startConversation(l.id).catch((e) => e.url);
    expect(first).toMatch(/^\/poruke\//);
    expect(second).toBe(first);
  });

  it("samo učesnik može slati poruke", async () => {
    const l = await newListing(ana.id);
    const c = await prisma.conversation.create({ data: { listingId: l.id, buyerId: marko.id, sellerId: ana.id } });
    as(lejla);
    expect(await sendMessage(c.id, "upad")).toEqual({ error: "Razgovor ne postoji." });
    as(marko);
    expect(await sendMessage(c.id, "   ")).toEqual({ error: "Poruka je prazna." });
    expect(await sendMessage(c.id, "Zdravo")).toEqual({});
  });

  it("dojam tek nakon razgovora, jednom po oglasu, ne sebi", async () => {
    const l = await newListing(ana.id);
    as(marko);
    expect(await addReview(marko.id, l.id, { rating: 5 })).toEqual({ error: "Ne možeš ocijeniti sebe." });
    expect(await addReview(ana.id, l.id, { rating: 5 })).toEqual({ error: "Dojam možeš ostaviti samo nakon razgovora o oglasu." });

    await prisma.conversation.create({
      data: { listingId: l.id, buyerId: marko.id, sellerId: ana.id, messages: { create: [{ senderId: marko.id, body: "Dostupno?" }, { senderId: ana.id, body: "Da" }] } },
    });
    expect(await addReview(ana.id, l.id, { rating: 6 })).toEqual({ error: "Izaberi ocjenu od 1 do 5." });
    expect(await addReview(ana.id, l.id, { rating: 5, body: "Top" })).toEqual({});
    expect(await addReview(ana.id, l.id, { rating: 4 })).toEqual({ error: "Već si ostavio/la dojam za ovaj oglas." });
  });

  it("razgovor bez poruka ne daje pravo na dojam", async () => {
    const l = await newListing(ana.id);
    as(marko);
    // startConversation pravi prazan razgovor čim kupac otvori chat
    await startConversation(l.id).catch(() => {});
    expect(await addReview(ana.id, l.id, { rating: 1 })).toEqual({ error: "Dojam možeš ostaviti samo nakon razgovora o oglasu." });
    // Ni kad piše samo jedna strana
    const c = await prisma.conversation.findFirstOrThrow({ where: { listingId: l.id } });
    await sendMessage(c.id, "1 zvjezdica jer mogu");
    expect(await addReview(ana.id, l.id, { rating: 1 })).toEqual({ error: "Dojam možeš ostaviti samo nakon razgovora o oglasu." });
  });
});
