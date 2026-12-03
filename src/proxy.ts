import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { getCollection } from "@/lib/collections";

const PROTECTED = [/^\/moj-ormar(\/|$)/, /^\/poruke(\/|$)/, /^\/oglasi\/novi$/, /^\/oglasi\/[^/]+\/uredi$/];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Nepostojeća kategorija: pravi 404 prije streama (u stranici bi notFound() poslije loading.tsx dao 200)
  const category = pathname.match(/^\/kategorije\/([^/]+)\/?$/);
  if (category) {
    if (getCollection(decodeURIComponent(category[1]))) return NextResponse.next();
    return NextResponse.rewrite(new URL("/_ne-postoji", request.url), { status: 404 });
  }

  // Optimistična provjera: bez session cookieja odmah na login. Prava provjera je na serveru.
  if (PROTECTED.some((re) => re.test(pathname)) && !getSessionCookie(request)) {
    const url = new URL("/prijava", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/moj-ormar/:path*", "/poruke/:path*", "/oglasi/novi", "/oglasi/:id/uredi", "/kategorije/:slug"],
};
