import { Search } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { Category, Condition, Gender } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { likedIdsFor, listingCardSelect } from "@/lib/queries";
import { searchListingIds } from "@/lib/search";
import { ListingCard, ListingGrid } from "./listing-card";
import { EmptyState } from "./ui";
import { plural } from "@/lib/utils";

export type SearchParams = Record<string, string | string[] | undefined>;

function str(v: string | string[] | undefined) {
  return typeof v === "string" && v ? v : undefined;
}

/** Samo stvarne vrijednosti enuma ("constructor" i sl. iz prototipa bi srušili Prisma upit) */
function oneOf<T extends string>(e: Record<string, T>, v: string | undefined) {
  return v && Object.hasOwn(e, v) ? (v as T) : undefined;
}

/** Lista artikala po URL filterima (?q, category, gender, condition, min, max, sort) unutar zadane kategorije */
export async function ListingResults({ params, base, userId }: { params: SearchParams; base: Prisma.ListingWhereInput; userId?: string }) {
  const q = str(params.q)?.trim().slice(0, 100);
  const category = oneOf(Category, str(params.category));
  const gender = oneOf(Gender, str(params.gender));
  const condition = oneOf(Condition, str(params.condition));
  const matchingIds = q ? await searchListingIds(q) : [];
  const min = Number(str(params.min)) || undefined;
  const max = Number(str(params.max)) || undefined;
  const sort = str(params.sort);

  const where: Prisma.ListingWhereInput = {
    status: { in: ["ACTIVE", "RESERVED"] },
    ...(category && { category }),
    ...(gender && { gender }),
    ...(condition && { condition }),
    ...((min || max) && { price: { gte: min, lte: max } }),
    ...(q && {
      OR: [
        { id: { in: matchingIds } },
        // Rezerva za lokalnu bazu sa SQL_ASCII enkodingom, gdje folding ne radi
        { title: { contains: q, mode: "insensitive" } },
        { brand: { contains: q, mode: "insensitive" } },
        { size: { equals: q, mode: "insensitive" } },
      ],
    }),
    ...base,
  };

  const orderBy: Prisma.ListingOrderByWithRelationInput =
    sort === "price_asc" ? { price: "asc" } : sort === "price_desc" ? { price: "desc" } : sort === "popular" ? { likes: { _count: "desc" } } : { createdAt: "desc" };

  const listings = await prisma.listing.findMany({ where, orderBy, take: 60, select: listingCardSelect });
  const liked = await likedIdsFor(userId, listings.map((l) => l.id));

  if (listings.length === 0) {
    return <EmptyState icon={<Search />} title="Nema rezultata" text="Trenutno nema artikala za ove filtere." />;
  }

  return (
    <>
      <p className="-mt-2 mb-6 text-[13px] text-muted">{listings.length} {plural(listings.length, ["artikal", "artikla", "artikala"])}</p>
      <ListingGrid>
        {listings.map((listing, i) => (
          <ListingCard key={listing.id} listing={listing} liked={liked.has(listing.id)} index={i} showLike={listing.seller.id !== userId} />
        ))}
      </ListingGrid>
    </>
  );
}
