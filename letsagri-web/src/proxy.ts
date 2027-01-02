import { NextRequest, NextResponse } from "next/server";

const PROTECTED_PREFIXES = ["/dashboard", "/portal", "/crop-scan", "/admin"];

/**
 * Next.js 16 server request gate protecting private routes before HTML renders.
 * Active whenever LETSAGRI_API_URL is configured (staging/prod/live local) or when
 * LETSAGRI_ENFORCE_LOGIN_IN_PREVIEW=true is explicitly enabled.
 */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (!isProtected) {
    return NextResponse.next();
  }

  const enforceAuth =
    Boolean(process.env.LETSAGRI_API_URL) ||
    process.env.LETSAGRI_ENFORCE_LOGIN_IN_PREVIEW === "true";

  if (!enforceAuth) {
    const res = NextResponse.next();
    res.headers.set("Cache-Control", "no-store, private");
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }

  const hasToken = Boolean(req.cookies.get("letsagri_access_token")?.value?.trim());
  if (!hasToken) {
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = `?next=${encodeURIComponent(`${pathname}${search}`)}`;
    const redirectRes = NextResponse.redirect(loginUrl);
    redirectRes.headers.set("Cache-Control", "no-store, private");
    redirectRes.headers.set("X-Robots-Tag", "noindex, nofollow");
    return redirectRes;
  }

  const res = NextResponse.next();
  res.headers.set("Cache-Control", "no-store, private");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = {
  matcher: ["/dashboard/:path*", "/portal/:path*", "/crop-scan/:path*", "/admin/:path*"],
};
