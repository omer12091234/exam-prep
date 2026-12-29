/** Origin of the current request from its headers (pages and actions have no request URL). */
export function requestOrigin(headers: Headers) {
  const host =
    headers.get("x-forwarded-host") ?? headers.get("host") ?? "localhost";
  const proto = headers.get("x-forwarded-proto") ?? "http";
  return `${proto.split(",")[0]}://${host}`;
}
