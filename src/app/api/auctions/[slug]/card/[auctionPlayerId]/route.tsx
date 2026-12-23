import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { siteConfig } from "@config";
import { getAuctionIdBySlug, listAuctionPlayers } from "@/lib/data/public";
import { formatPoints } from "@/lib/format";
import { getSnapshot } from "@/lib/live/engine";
import { mediaUrl } from "@/lib/media";

/**
 * "Save player card": a 1080x1350 PNG of a sold player, graded in the buying
 * team's colours like the live stage card. Public data only; 404 for unsold players.
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string; auctionPlayerId: string }> }) {
  const { slug, auctionPlayerId } = await params;
  const a = await getAuctionIdBySlug(slug);
  if (!a) return new Response("Not found", { status: 404 });
  const s = await getSnapshot(a.id);
  if (!s) return new Response("Not found", { status: 404 });
  const p = (await listAuctionPlayers(a.id)).find((x) => x.auctionPlayerId === auctionPlayerId);
  if (!p || (p.status !== "sold" && p.status !== "retained") || !p.soldToTeamId) return new Response("Not found", { status: 404 });
  const team = s.teams.find((t) => t.id === p.soldToTeamId);
  const role = s.auction.sportConfig.roles.find((r) => r.key === p.roleKey)?.label ?? p.roleKey;

  const fonts = join(process.cwd(), "src", "assets", "card");
  const [black, semi, emblemPng] = await Promise.all([
    readFile(join(fonts, "plus-jakarta-sans-latin-800-normal.woff")),
    readFile(join(fonts, "plus-jakarta-sans-latin-600-normal.woff")),
    readFile(join(process.cwd(), "src", "assets", "brand", "emblem-256.png")),
  ]);
  const emblem = `data:image/png;base64,${emblemPng.toString("base64")}`;

  // Photos and logos are stored as WebP; the renderer needs PNG, so convert here.
  const toPng = async (path: string | null | undefined, w: number, h: number, fit: "cover" | "contain") => {
    const url = mediaUrl(path);
    if (!url) return null;
    try {
      let raw: Buffer;
      if (url.startsWith("/")) raw = await readFile(join(process.cwd(), "public", url));
      else {
        const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        raw = Buffer.from(await res.arrayBuffer());
      }
      const png = await sharp(raw).resize(w, h, { fit, position: "top", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
      return `data:image/png;base64,${png.toString("base64")}`;
    } catch (err) {
      // Logged without the URL; the card still renders without this image.
      console.error(`player card: could not load ${fit === "contain" ? "team logo" : "player photo"}:`, err instanceof Error ? err.message : err);
      return null;
    }
  };
  const [photo, logo] = await Promise.all([toPng(p.photoPath, 600, 800, "cover"), toPng(team?.logoPath, 320, 320, "contain")]);
  const initials = p.fullName.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const unit = s.auction.pointsUnitLabel;
  // Graded in the buying team's colours, like the live stage card.
  const hex = (v: string | undefined | null) => (v && /^#[0-9a-f]{6}$/i.test(v) ? v : null);
  const c1 = hex(team?.primaryColor) ?? "#6d6ff2";
  const c2 = hex(team?.secondaryColor) ?? c1;
  const stripes = Array.from({ length: 26 }, (_, i) => i);

  const image = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", background: "#08080b", color: "#fafafa", fontFamily: "Jakarta" }}>
        {/* Team colour grade */}
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", display: "flex", backgroundImage: `linear-gradient(150deg, ${c1}cc 0%, ${c1}40 34%, rgba(8,8,11,0) 62%)` }} />
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", display: "flex", backgroundImage: `radial-gradient(70% 50% at 100% 100%, ${c2}80, rgba(8,8,11,0) 70%)` }} />
        {/* Jersey stripes, fading out towards the centre */}
        <div style={{ position: "absolute", top: -400, left: -300, width: 1200, height: 1200, display: "flex", transform: "rotate(25deg)", opacity: 0.16 }}>
          {stripes.map((i) => (
            <div key={i} style={{ width: 4, height: "100%", marginRight: 26, background: `linear-gradient(180deg, ${c2}, rgba(0,0,0,0) 80%)` }} />
          ))}
        </div>
        {/* Team logo watermark */}
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} width={720} height={720} alt="" style={{ position: "absolute", right: -200, top: 360, opacity: 0.14, transform: "rotate(-10deg)" }} />
        ) : null}
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 10, display: "flex", backgroundImage: `linear-gradient(90deg, ${c1}, ${c2})` }} />

        <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", padding: "64px 72px 56px" }}>
          {/* Tournament name across the top */}
          <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 34 }}>
            <div style={{ fontSize: 50, fontWeight: 800, letterSpacing: 4, textTransform: "uppercase", textAlign: "center", lineHeight: 1.05 }}>{s.auction.name}</div>
            <div style={{ marginTop: 14, width: 220, height: 6, borderRadius: 6, display: "flex", backgroundImage: `linear-gradient(90deg, ${c1}, ${c2})` }} />
          </div>
          <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ width: 170, height: 170, borderRadius: 40, display: "flex", alignItems: "center", justifyContent: "center", background: logo ? "rgba(0,0,0,0.4)" : c1, border: `4px solid ${c2}`, boxShadow: `0 20px 50px ${c1}88`, fontSize: 44, fontWeight: 800, color: "#ffffff" }}>
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logo} width={140} height={140} alt="" />
              ) : (
                (team?.shortName ?? "")
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", textAlign: "right", maxWidth: 720 }}>
              <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: 8, color: "rgba(255,255,255,0.6)", textTransform: "uppercase" }}>Bought by</div>
              <div style={{ marginTop: 6, fontSize: 40, fontWeight: 800, letterSpacing: 3, textTransform: "uppercase" }}>{team?.name ?? ""}</div>
            </div>
          </div>

          <div style={{ marginTop: 30, display: "flex", position: "relative", padding: 6, borderRadius: 46, backgroundImage: `linear-gradient(160deg, ${c1}, ${c2})`, boxShadow: `0 40px 90px ${c1}99` }}>
            <div style={{ width: 380, height: 475, borderRadius: 40, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", backgroundImage: `radial-gradient(85% 65% at 50% 100%, ${c1}aa, #121212 78%)` }}>
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} width={380} height={507} alt="" style={{ objectFit: "cover" }} />
              ) : (
                <div style={{ fontSize: 150, fontWeight: 800, color: "rgba(255,255,255,0.3)" }}>{initials}</div>
              )}
            </div>
            <div style={{ position: "absolute", bottom: 34, right: -46, display: "flex", padding: "10px 28px", borderRadius: 18, border: "4px solid #22c55e", background: "rgba(0,0,0,0.7)", color: "#4ade80", fontSize: 40, fontWeight: 800, letterSpacing: 6, transform: "rotate(-12deg)" }}>SOLD</div>
          </div>

          <div style={{ marginTop: 34, fontSize: 80, fontWeight: 800, letterSpacing: -3, textTransform: "uppercase", textAlign: "center", lineHeight: 1 }}>{p.fullName}</div>
          <div style={{ marginTop: 18, width: 140, height: 8, borderRadius: 8, display: "flex", backgroundImage: `linear-gradient(90deg, ${c1}, ${c2})` }} />
          <div style={{ marginTop: 18, fontSize: 26, fontWeight: 600, letterSpacing: 10, color: "rgba(255,255,255,0.7)", textTransform: "uppercase" }}>{role}</div>

          <div style={{ marginTop: "auto", display: "flex", alignItems: "baseline", justifyContent: "center", gap: 16, padding: "24px 84px", borderRadius: 36, border: `2px solid ${c2}`, backgroundImage: `linear-gradient(135deg, ${c1}cc, ${c2}66)` }}>
            <div style={{ fontSize: 80, fontWeight: 800 }}>{formatPoints(p.soldPrice)}</div>
            <div style={{ fontSize: 32, fontWeight: 600, color: "rgba(255,255,255,0.8)" }}>{unit}</div>
          </div>
          <div style={{ marginTop: 26, display: "flex", alignItems: "center", gap: 14 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={emblem} width={44} height={44} alt="" style={{ borderRadius: 10 }} />
            <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: 6, color: "rgba(255,255,255,0.7)", textTransform: "uppercase" }}>{siteConfig.brandName || ""}</div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
      fonts: [
        { name: "Jakarta", data: black, weight: 800, style: "normal" },
        { name: "Jakarta", data: semi, weight: 600, style: "normal" },
      ],
    },
  );
  const safe = p.fullName.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "player";
  const headers = new Headers(image.headers);
  headers.set("Content-Disposition", `attachment; filename="${safe}-card.png"`);
  headers.set("Cache-Control", "no-store");
  void req;
  return new Response(image.body, { status: 200, headers });
}
