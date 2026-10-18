import { NextRequest, NextResponse } from "next/server";

// Everything that needs an account. Browsing (/marketplace, /ai, /terms,
// /privacy, the auth screens) is deliberately absent: guests are welcome
// there — /ai shows them a preview of the assistant instead of a wall.
const PROTECTED_PREFIXES = [
  "/bookings",
  "/book",
  "/listings",
  "/farms",
  "/equipment",
  "/requests",
  // HƏRRAC (disabled): "/auctions/mine",
  "/admin",
  "/messages",
  "/profile",
  "/support",
  "/notifications",
  "/tractor",
];
const TOKEN_COOKIE = "hf_token";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (!PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.next();
  }
  const token = req.cookies.get(TOKEN_COOKIE)?.value;
  if (!token) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    // Carry where they were headed, so signing in resumes it instead of
    // dumping them on a dashboard (a guest tapping "order" ends up ordering).
    url.search = `?next=${encodeURIComponent(pathname + req.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/bookings/:path*",
    "/book/:path*",
    "/listings/:path*",
    "/farms/:path*",
    "/equipment/:path*",
    "/requests/:path*",
    // HƏRRAC (disabled): "/auctions/mine/:path*",
    "/admin/:path*",
    "/messages/:path*",
    "/profile/:path*",
    "/support/:path*",
    "/notifications/:path*",
    "/tractor/:path*",
  ],
};
