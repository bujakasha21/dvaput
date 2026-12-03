"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ListingStatus } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fieldErrors, parseListingForm } from "@/lib/listing-schema";

export type ListingFormState = { errors?: Record<string, string>; message?: string } | undefined;

export async function saveListing(listingId: string | null, _prev: ListingFormState, formData: FormData): Promise<ListingFormState> {
  const session = await getSession();
  if (!session) redirect("/prijava");

  const parsed = parseListingForm(formData);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: "Provjeri označena polja." };

  const { images, ...data } = parsed.data;
  const imageRows = images.map((url, position) => ({ url, position }));

  let id = listingId;
  if (listingId) {
    const existing = await prisma.listing.findUnique({ where: { id: listingId }, select: { sellerId: true } });
    if (!existing || existing.sellerId !== session.user.id) return { message: "Nemaš pravo uređivati ovaj oglas." };
    await prisma.$transaction([
      prisma.listingImage.deleteMany({ where: { listingId } }),
      prisma.listing.update({ where: { id: listingId }, data: { ...data, images: { create: imageRows } } }),
    ]);
  } else {
    const listing = await prisma.listing.create({
      data: { ...data, sellerId: session.user.id, images: { create: imageRows } },
    });
    id = listing.id;
  }

  revalidatePath("/");
  revalidatePath("/moj-ormar");
  redirect(`/oglasi/${id}?saved=1`);
}

async function ownListing(listingId: string) {
  const session = await getSession();
  if (!session) redirect("/prijava");
  const listing = await prisma.listing.findUnique({ where: { id: listingId }, select: { sellerId: true } });
  if (!listing || listing.sellerId !== session.user.id) throw new Error("FORBIDDEN");
  return session.user;
}

export async function deleteListing(listingId: string) {
  await ownListing(listingId);
  await prisma.listing.delete({ where: { id: listingId } });
  revalidatePath("/");
  revalidatePath("/moj-ormar");
}

export async function setListingStatus(listingId: string, status: ListingStatus, buyerId?: string | null) {
  await ownListing(listingId);
  // Kupac može biti samo neko s kim postoji prepiska o ovom oglasu (isto što nudi lista na stranici oglasa)
  if (status === "SOLD" && buyerId) {
    const wrote = await prisma.conversation.count({ where: { listingId, buyerId, messages: { some: {} } } });
    if (!wrote) throw new Error("INVALID_BUYER");
  }
  await prisma.listing.update({
    where: { id: listingId },
    data: {
      status,
      soldAt: status === "SOLD" ? new Date() : null,
      buyerId: status === "SOLD" ? (buyerId ?? null) : null,
    },
  });
  revalidatePath("/");
  revalidatePath("/moj-ormar");
  revalidatePath(`/oglasi/${listingId}`);
}

export async function toggleLike(listingId: string): Promise<{ liked: boolean } | { error: "auth" | "not_found" }> {
  const session = await getSession();
  if (!session) return { error: "auth" };
  if (!(await prisma.listing.count({ where: { id: listingId } }))) return { error: "not_found" };
  const key = { userId_listingId: { userId: session.user.id, listingId } };
  const existing = await prisma.like.findUnique({ where: key });
  if (existing) await prisma.like.delete({ where: key });
  else await prisma.like.create({ data: { userId: session.user.id, listingId } });
  revalidatePath("/moj-ormar");
  return { liked: !existing };
}
