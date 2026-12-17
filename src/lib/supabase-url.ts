/**
 * The Supabase project address, cleaned up. People often paste the REST URL
 * ("https://abc.supabase.co/rest/v1/") or add a trailing slash; every request
 * the site makes needs only "https://abc.supabase.co", so anything after the
 * host is dropped. Works on the server and in the browser.
 */
export function supabaseOrigin(raw: string | undefined = process.env.NEXT_PUBLIC_SUPABASE_URL): string {
  const v = raw?.trim();
  if (!v) return "";
  try {
    return new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`).origin;
  } catch {
    return "";
  }
}

/** True when the pasted value had something after the host (worth telling the admin). */
export function supabaseUrlHasPath(raw: string | undefined = process.env.NEXT_PUBLIC_SUPABASE_URL): boolean {
  const v = raw?.trim();
  if (!v) return false;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    return u.pathname.replace(/\/+$/, "") !== "" || u.search !== "";
  } catch {
    return false;
  }
}
