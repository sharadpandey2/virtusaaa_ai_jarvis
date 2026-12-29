export function reqCookie(req: any, name: string): string | undefined {
  if (!req || !req.headers || !req.headers.cookie) return undefined;
  const m = req.headers.cookie.match(new RegExp(`(^|;\\s*)${escapeRegex(name)}=([^;]+)`));
  return m ? m[2] : undefined;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
