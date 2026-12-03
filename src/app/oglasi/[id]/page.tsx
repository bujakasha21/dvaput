import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getTrust, likedIdsFor, listingCardSelect } from "@/lib/queries";
import { CATEGORY_LABELS, CONDITION_HINTS, CONDITION_LABELS, GENDER_LABELS } from "@/lib/constants";
import { formatPrice, timeAgo, plural } from "@/lib/utils";
import { categoryHref } from "@/lib/collections";
import { SITE_URL, absoluteUrl } from "@/lib/site";
import { startConversation } from "@/app/actions/social";
import { ImageSlider } from "@/components/image-slider";
import { LikeButton } from "@/components/like-button";
import { ShareButton } from "@/components/share-button";
import { Avatar } from "@/components/avatar";
import { Stars, TrustBadge } from "@/components/rating";
import { Badge, Button, SectionTitle, linkButton } from "@/components/ui";
import { ListingCard, ListingGrid } from "@/components/listing-card";
import { Comments } from "./comments";
import { OwnerActions } from "@/components/owner-actions";

// cache(): generateMetadata i stranica dijele isti upit
const getListing = cache(async (id: string) =>
  prisma.listing.findUnique({
    where: { id },
    include: {
      images: { orderBy: { position: "asc" } },
      seller: { select: { id: true, name: true, image: true, city: true, createdAt: true } },
      comments: { orderBy: { createdAt: "asc" }, include: { author: { select: { id: true, name: true, image: true } } } },
      _count: { select: { likes: true } },
      // Za "Prodano kome": samo kupci koji su stvarno pisali
      conversations: { where: { messages: { some: {} } }, select: { buyer: { select: { id: true, name: true } } } },
    },
  }),
);

export async function generateMetadata({ params }: PageProps<"/oglasi/[id]">): Promise<Metadata> {
  const { id } = await params;
  const listing = await getListing(id);
  if (!listing) return { robots: { index: false } };
  const description = `${formatPrice(listing.price)} · ${CONDITION_LABELS[listing.condition]}${listing.size ? ` · vel. ${listing.size}` : ""} — ${listing.description.slice(0, 120)}`;
  const image = listing.images[0]?.url;
  return {
    title: listing.title,
    description,
    alternates: { canonical: `/oglasi/${id}` },
    robots: listing.status === "SOLD" ? { index: false } : undefined,
    openGraph: { type: "website", url: `/oglasi/${id}`, title: listing.title, description, images: image ? [{ url: absoluteUrl(image), alt: listing.title }] : undefined },
  };
}

export default async function ListingPage({ params }: PageProps<"/oglasi/[id]">) {
  const { id } = await params;
  const [listing, session] = await Promise.all([getListing(id), getSession()]);
  if (!listing) notFound();

  const userId = session?.user.id;
  const isOwner = userId === listing.sellerId;
  if (!isOwner) await prisma.listing.update({ where: { id }, data: { views: { increment: 1 } } });

  const [trust, sellerCount, liked, more] = await Promise.all([
    getTrust(listing.sellerId),
    prisma.listing.count({ where: { sellerId: listing.sellerId, status: "SOLD" } }),
    likedIdsFor(userId, [id]),
    prisma.listing.findMany({
      where: { sellerId: listing.sellerId, status: "ACTIVE", id: { not: id } },
      take: 5,
      orderBy: { createdAt: "desc" },
      select: listingCardSelect,
    }),
  ]);

  const details = [
    { label: "Kategorija", value: CATEGORY_LABELS[listing.category] },
    { label: "Za", value: GENDER_LABELS[listing.gender] },
    { label: "Veličina", value: listing.size },
    { label: "Boja", value: listing.color },
    { label: "Materijal", value: listing.material },
  ].filter((d) => d.value);

  return (
    <div className={`mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-10 ${!isOwner && listing.status !== "SOLD" ? "pb-28 lg:pb-10" : ""}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: productJsonLd(listing) }} />
      <nav className="mb-6 flex gap-1.5 text-[13px] text-muted">
        <Link href="/" className="hover:text-ink">Početna</Link>
        <span>/</span>
        <Link href={categoryHref(listing.category)} className="hover:text-ink">{CATEGORY_LABELS[listing.category]}</Link>
      </nav>

      <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
        <div className="animate-fade-up">
          <ImageSlider images={listing.images.map((i) => i.url)} alt={listing.title} />
        </div>

        <div className="animate-fade-up lg:sticky lg:top-24 lg:self-start [animation-delay:60ms]">
          {listing.brand && <p className="text-[13px] tracking-wide text-muted uppercase">{listing.brand}</p>}
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{listing.title}</h1>
          <div className="mt-4 flex items-baseline gap-3">
            <p className="text-2xl font-medium">{formatPrice(listing.price)}</p>
            {listing.negotiable && <span className="text-[13px] text-muted">po dogovoru</span>}
            {listing.status !== "ACTIVE" && <Badge className="ml-auto">{listing.status === "SOLD" ? "Prodano" : "Rezervisano"}</Badge>}
          </div>

          <dl className="mt-8 divide-y divide-line border-y border-line text-sm">
            {[...details, { label: "Stanje", value: CONDITION_LABELS[listing.condition] }, { label: "Lokacija", value: listing.city }, { label: "Dostava", value: listing.shipping ? "Moguća" : "Samo lično preuzimanje" }]
              .filter((d) => d.value)
              .map((d) => (
                <div key={d.label} className="flex justify-between gap-4 py-3">
                  <dt className="text-muted">{d.label}</dt>
                  <dd className="text-right">{d.value}</dd>
                </div>
              ))}
          </dl>
          <p className="mt-2 text-xs text-muted">{CONDITION_HINTS[listing.condition]}</p>

          <div className="mt-8">
            {isOwner ? (
              <div className="flex flex-wrap gap-2">
                <Link href={`/oglasi/${id}/uredi`} className={linkButton.outline}>Uredi</Link>
                <OwnerActions listingId={id} status={listing.status} buyers={uniqueBuyers(listing.conversations)} />
              </div>
            ) : (
              <div className="flex gap-2">
                {listing.status !== "SOLD" && (
                  <form action={startConversation.bind(null, id)} className="flex-1">
                    <Button type="submit" size="lg" className="w-full">Pošalji poruku</Button>
                  </form>
                )}
                <LikeButton listingId={id} liked={liked.has(id)} count={listing._count.likes} variant="pill" />
                <ShareButton title={listing.title} />
              </div>
            )}
          </div>


          <p className="mt-8 text-sm leading-relaxed whitespace-pre-line text-neutral-700">{listing.description}</p>
          <p className="mt-4 text-xs text-muted">
            Objavljeno {timeAgo(listing.createdAt)} · {listing.views} {plural(listing.views, ["pregled", "pregleda", "pregleda"])}
          </p>

          <Link href={`/korisnici/${listing.seller.id}`} className="group mt-8 flex items-center gap-3 border-t border-line pt-6">
            <Avatar name={listing.seller.name} image={listing.seller.image} size={44} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium group-hover:underline">{listing.seller.name}</p>
              <p className="flex items-center gap-1.5 text-xs text-muted">
                {trust.count ? (
                  <>
                    <Stars value={trust.average} size={11} /> {trust.average} ({trust.count})
                  </>
                ) : (
                  "Bez dojmova"
                )}
                <span>· {sellerCount} prodano</span>
              </p>
            </div>
            <TrustBadge trust={trust} />
          </Link>
        </div>
      </div>

      <div className="mt-20 max-w-2xl">
        <Comments
          listingId={id}
          sellerId={listing.sellerId}
          userId={userId}
          comments={listing.comments.map((c) => ({ id: c.id, body: c.body, createdAt: c.createdAt.toISOString(), author: c.author }))}
        />
      </div>

      {more.length > 0 && (
        <section className="mt-20">
          <SectionTitle aside={<Link href={`/korisnici/${listing.seller.id}`} className="text-[13px] text-muted hover:text-ink">Svi artikli →</Link>}>
            Još od {listing.seller.name.split(" ")[0]}
          </SectionTitle>
          <ListingGrid>
            {more.map((l, i) => (
              <ListingCard key={l.id} listing={l} index={i} showLike={false} />
            ))}
          </ListingGrid>
        </section>
      )}
      {/* Mobitel: cijena i poruka uvijek pri ruci dok se skrola kroz slike i opis (van animiranog roditelja: transform bi pokvario position: fixed) */}
      {!isOwner && listing.status !== "SOLD" && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] text-muted">{listing.title}</p>
            <p className="font-semibold">{formatPrice(listing.price)}</p>
          </div>
          <form action={startConversation.bind(null, id)}>
            <Button type="submit">Pošalji poruku</Button>
          </form>
        </div>
      )}
    </div>
  );
}

function uniqueBuyers(conversations: { buyer: { id: string; name: string } }[]) {
  return [...new Map(conversations.map((c) => [c.buyer.id, c.buyer])).values()];
}

const SCHEMA_CONDITION = { NEW_WITH_TAGS: "NewCondition", NEW: "NewCondition", VERY_GOOD: "UsedCondition", GOOD: "UsedCondition", SATISFACTORY: "UsedCondition" } as const;
const SCHEMA_AVAILABILITY = { ACTIVE: "InStock", RESERVED: "LimitedAvailability", SOLD: "SoldOut" } as const;

/** Strukturirani podaci za Google (Product + Offer). "<" se escapuje da tekst oglasa ne može zatvoriti <script>. */
function productJsonLd(listing: NonNullable<Awaited<ReturnType<typeof getListing>>>) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: listing.title,
    description: listing.description,
    image: listing.images.map((i) => absoluteUrl(i.url)),
    ...(listing.brand && { brand: { "@type": "Brand", name: listing.brand } }),
    ...(listing.color && { color: listing.color }),
    ...(listing.size && { size: listing.size }),
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/oglasi/${listing.id}`,
      price: listing.price,
      priceCurrency: "BAM",
      itemCondition: `https://schema.org/${SCHEMA_CONDITION[listing.condition]}`,
      availability: `https://schema.org/${SCHEMA_AVAILABILITY[listing.status]}`,
      seller: { "@type": "Person", name: listing.seller.name },
    },
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
