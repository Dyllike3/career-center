/**
 * Supabase server client for route handlers and server components
 * (Supabase docs, Next.js server-side auth, read 2026-12-12). A new client per
 * request; setAll is a no-op where cookies are read-only (server components),
 * because src/proxy.ts refreshes the session there.
 */
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseEnv } from "../config";

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const { url, publishableKey } = supabaseEnv();
  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a server component: cookies are read-only there.
        }
      },
    },
  });
}
