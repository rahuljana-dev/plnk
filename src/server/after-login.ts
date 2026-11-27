import "server-only";

import { cookies } from "next/headers";

import { NEXT_COOKIE, safeNextPath } from "@/lib/next-path";

/** Reads and clears the page the user was heading to before signing in. */
export async function takeNextPath() {
  const store = await cookies();
  const next = store.get(NEXT_COOKIE)?.value;
  if (next) store.delete(NEXT_COOKIE);
  return safeNextPath(next);
}
