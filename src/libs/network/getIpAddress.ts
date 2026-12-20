export function getIpAddress(source: Request | Headers): string {
  const headers = source instanceof Request ? source.headers : source;

  // Prioritaskan CF-Connecting-IP saat berada di belakang Cloudflare Tunnel + Traefik
  const cfIp = headers.get("cf-connecting-ip")?.trim();
  if (cfIp) {
    return cfIp;
  }

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  const forwardedFor = headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }

  return "unknown";
}
