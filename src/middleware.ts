import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const guards: Record<string,string[]> = {
  "/d/settings": ["admin"],
  "/d/shipments": ["admin","supervisor"],
  "/d/reports": ["admin","supervisor"],
  "/d/ops": ["admin","supervisor"]
};

// This middleware is a basic example. For robust security,
// you would decode a Firebase Auth token from a cookie.
// We're currently relying on client-side guards and Firestore rules.
export function middleware(req:NextRequest){
  const path = req.nextUrl.pathname;
  const entry = Object.entries(guards).find(([p])=> path.startsWith(p));
  if(!entry) return NextResponse.next();

  // Example: Check for a role header (injected by a reverse proxy)
  const role = req.headers.get("x-user-role");
  const allowed = entry[1];
  if(!role || !allowed.includes(role)) {
    return NextResponse.rewrite(new URL("/403", req.url));
  }

  return NextResponse.next();
}

export const config = { matcher: ["/d/:path*", "/m/:path*", "/api/:path*"] };
