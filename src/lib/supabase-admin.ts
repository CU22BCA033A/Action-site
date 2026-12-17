/**
 * Server-to-Supabase requests with the service key. Supabase has two key
 * styles: the classic service_role key (a JWT, "eyJ...") and the newer secret
 * key ("sb_secret_..."). A JWT goes in both apikey and Authorization; a
 * secret key only in apikey, because the gateway refuses it as a Bearer token.
 */
export function serviceHeaders(key: string, extra: Record<string, string> = {}): Record<string, string> {
  const k = key.trim();
  return { apikey: k, ...(k.startsWith("eyJ") ? { Authorization: `Bearer ${k}` } : {}), ...extra };
}

export const MEDIA_BUCKET_SETTINGS = {
  id: "media",
  name: "media",
  public: true,
  file_size_limit: 3 * 1024 * 1024,
  allowed_mime_types: ["image/webp"],
};

/** Creates the public media bucket if it is missing. Returns a plain-words problem, or null when it exists. */
export async function ensureMediaBucket(baseUrl: string, key: string): Promise<string | null> {
  const base = baseUrl.replace(/\/$/, "");
  const res = await fetch(`${base}/storage/v1/bucket`, {
    method: "POST",
    headers: serviceHeaders(key, { "Content-Type": "application/json" }),
    body: JSON.stringify(MEDIA_BUCKET_SETTINGS),
    cache: "no-store",
  });
  if (res.ok) return null;
  const text = await res.text().catch(() => "");
  if (/already exists|duplicate/i.test(text)) return null;
  if (res.status === 401 || res.status === 403) return `Supabase refused the service key (${res.status}). Copy the service_role or secret key again into SUPABASE_SERVICE_ROLE_KEY.`;
  return `Could not create the media bucket (${res.status}): ${text.slice(0, 160)}`;
}

/** Whether the media bucket exists and the key can reach it. */
export async function checkMediaBucket(baseUrl: string, key: string): Promise<{ ok: boolean; detail: string }> {
  const base = baseUrl.replace(/\/$/, "");
  try {
    const res = await fetch(`${base}/storage/v1/bucket/media`, { headers: serviceHeaders(key), cache: "no-store" });
    if (res.ok) return { ok: true, detail: "Photo storage (the media bucket) is ready." };
    if (res.status === 401 || res.status === 403) return { ok: false, detail: "Supabase refused SUPABASE_SERVICE_ROLE_KEY. Copy the service_role (or secret) key again from Supabase > Project Settings > API Keys, then redeploy." };
    const problem = await ensureMediaBucket(base, key);
    return problem ? { ok: false, detail: problem } : { ok: true, detail: "Photo storage was missing and has been created." };
  } catch {
    return { ok: false, detail: "Could not reach Supabase storage. Check NEXT_PUBLIC_SUPABASE_URL." };
  }
}
