/**
 * Next.js 16 Proxy (formerly middleware): refreshes the Supabase session
 * cookie and redirects signed-out visitors away from private pages. API
 * routes are never redirected; they answer 401 JSON themselves (withUser).
 */
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { devUserFromCookie, DEV_SESSION_COOKIE } from "@/server/auth/devSession";
import { resolveBackend, supabaseEnv } from "@/server/config";

const PRIVATE_PREFIXES = [
  "/profile",
  "/experience",
  "/gap-analysis",
  "/resume-import",
  "/jobs",
  "/interview",
  "/portfolio",
  "/planner",
  "/applications",
];

export function isPrivatePath(pathname: string): boolean {
  return PRIVATE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function redirectToLogin(request: NextRequest): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (resolveBackend() === "memory") {
    const user = devUserFromCookie(request.cookies.get(DEV_SESSION_COOKIE)?.value);
    if (!user && isPrivatePath(pathname)) return redirectToLogin(request);
    return NextResponse.next();
  }

  // Supabase: refresh the session and keep cookies in sync (Supabase SSR docs).
  let response = NextResponse.next({ request });
  const { url, publishableKey } = supabaseEnv();
  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet)
          response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims && isPrivatePath(pathname)) {
    const redirect = redirectToLogin(request);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
