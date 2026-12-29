/** A "next" value from the URL as a path on this site; anything that leaves it becomes "/". */
export function safeNext(next: string | null, origin: string) {
  if (!next?.startsWith("/")) return "/";
  try {
    // Parsed like the browser does: "//evil.com" and "/\evil.com" are other sites.
    const url = new URL(next, origin);
    return url.origin === origin ? url.pathname + url.search : "/";
  } catch {
    return "/";
  }
}
