import { NextRequest, NextResponse } from "next/server";

const PROTECTED_PREFIXES = ["/farmer", "/owner", "/operator", "/admin"];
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
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/farmer/:path*", "/owner/:path*", "/operator/:path*", "/admin/:path*"],
};
