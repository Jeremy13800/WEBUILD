import { NextResponse, type NextRequest } from "next/server";
import { isInternalPreview } from "@/lib/showcase";

/**
 * Les médias des projets non autorisés (public/preview/*) ne sont servis qu'en
 * aperçu interne. Sans ce verrou, un `next start` local les exposerait en
 * clair, directement ou via l'optimiseur d'images, même dans la version publique.
 */
export function middleware(request: NextRequest) {
  if (isInternalPreview()) return NextResponse.next();
  const { pathname, searchParams } = request.nextUrl;
  const target = pathname === "/_next/image" ? (searchParams.get("url") ?? "") : pathname;
  if (target.startsWith("/preview/") || target.includes("/preview/")) {
    return new NextResponse(null, { status: 404 });
  }
  return NextResponse.next();
}

export const config = { matcher: ["/preview/:path*", "/_next/image"] };
