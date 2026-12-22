import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { siteConfig } from "@config";
import { formatPoints } from "@/lib/format";
import { brandEmblem, imageDataUrl, imageMap, rgba } from "@/lib/export/images";
import { fileName, getExportModel } from "@/lib/export/model";

export const dynamic = "force-dynamic";

/**
 * "Download squad image": one team's squad as a PNG for social media, in the
 * team's colours with its logo, every player's photo, name, role and price.
 * 1080 wide; the height grows with the squad. Public data only.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string; teamId: string }> }) {
  const { slug, teamId } = await params;
  const m = await getExportModel(slug);
  const team = m?.teams.find((t) => t.id === teamId);
  if (!m || !team) return new Response("Not found", { status: 404 });

  const fonts = join(process.cwd(), "src", "assets", "card");
  const [black, semi, emblem, logo, photos] = await Promise.all([
    readFile(join(fonts, "plus-jakarta-sans-latin-800-normal.woff")),
    readFile(join(fonts, "plus-jakarta-sans-latin-600-normal.woff")),
    brandEmblem(),
    imageDataUrl(team.logoPath, 360, 360, "contain"),
    imageMap(team.squad.map((p) => p.photoPath), 320, 400, "cover"),
  ]);

  const W = 1080;
  const pad = 56;
  const n = team.squad.length;
  const cols = n <= 6 ? 3 : n <= 12 ? 4 : 5;
  const gap = 18;
  const tileW = Math.floor((W - pad * 2 - gap * (cols - 1)) / cols);
  const photoH = Math.round(tileW * 1.2);
  const tileH = photoH + 118;
  const rows = Math.max(1, Math.ceil(n / cols));
  const headerH = 470;
  const H = Math.max(1350, headerH + rows * tileH + (rows - 1) * gap + 150);
  const { c1, c2 } = team;
  const stripes = Array.from({ length: 30 }, (_, i) => i);

  const image = new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", position: "relative", overflow: "hidden", background: "#07070a", color: "#ffffff", fontFamily: "Jakarta" }}>
        <div style={{ position: "absolute", top: 0, left: 0, width: W, height: H, display: "flex", backgroundImage: `linear-gradient(165deg, ${rgba(c1, 0.95)} 0%, ${rgba(c1, 0.35)} 22%, rgba(7,7,10,0) 48%)` }} />
        <div style={{ position: "absolute", top: 0, left: 0, width: W, height: H, display: "flex", backgroundImage: `radial-gradient(70% 35% at 50% 100%, ${rgba(c1, 0.45)}, rgba(7,7,10,0) 70%)` }} />
        <div style={{ position: "absolute", top: -300, left: -200, width: 1400, height: 1100, display: "flex", transform: "rotate(25deg)", opacity: 0.14 }}>
          {stripes.map((i) => (
            <div key={i} style={{ width: 5, height: "100%", marginRight: 30, background: `linear-gradient(180deg, ${c2}, rgba(0,0,0,0) 75%)` }} />
          ))}
        </div>
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} width={760} height={760} alt="" style={{ position: "absolute", right: -230, top: 40, opacity: 0.12, transform: "rotate(-10deg)" }} />
        ) : null}
        <div style={{ position: "absolute", top: 0, left: 0, width: W, height: 12, display: "flex", backgroundImage: `linear-gradient(90deg, ${c1}, ${c2})` }} />

        <div style={{ position: "relative", width: W, height: H, display: "flex", flexDirection: "column", padding: `64px ${pad}px 48px` }}>
          <div style={{ display: "flex", justifyContent: "center", fontSize: 30, fontWeight: 800, letterSpacing: 6, textTransform: "uppercase", color: "rgba(255,255,255,0.9)" }}>{m.auctionName}</div>
          <div style={{ display: "flex", alignItems: "center", marginTop: 40 }}>
            <div style={{ width: 200, height: 200, borderRadius: 48, display: "flex", alignItems: "center", justifyContent: "center", background: logo ? "rgba(0,0,0,0.35)" : c1, border: `5px solid ${c2}`, boxShadow: `0 24px 60px ${rgba(c1, 0.6)}`, fontSize: 60, fontWeight: 800 }}>
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logo} width={160} height={160} alt="" />
              ) : (
                team.shortName
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", marginLeft: 40, flex: 1 }}>
              <div style={{ display: "flex", fontSize: 24, fontWeight: 800, letterSpacing: 10, color: "rgba(255,255,255,0.75)" }}>OFFICIAL SQUAD</div>
              <div style={{ display: "flex", marginTop: 8, fontSize: team.name.length > 18 ? 60 : 76, fontWeight: 800, lineHeight: 1, letterSpacing: -2, textTransform: "uppercase" }}>{team.name}</div>
              <div style={{ display: "flex", marginTop: 22, gap: 14 }}>
                {[
                  [`${n}`, n === 1 ? "player" : "players"],
                  [formatPoints(team.spent), `${m.unit} spent`],
                  [formatPoints(team.remaining), "left"],
                ].map(([v, k]) => (
                  <div key={k} style={{ display: "flex", alignItems: "baseline", gap: 8, padding: "10px 18px", borderRadius: 16, background: "rgba(0,0,0,0.35)", border: `2px solid ${rgba(c2, 0.6)}` }}>
                    <div style={{ display: "flex", fontSize: 30, fontWeight: 800 }}>{v}</div>
                    <div style={{ display: "flex", fontSize: 18, fontWeight: 600, color: "rgba(255,255,255,0.75)" }}>{k}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap, marginTop: 56 }}>
            {team.squad.length === 0 ? <div style={{ display: "flex", fontSize: 30, color: "rgba(255,255,255,0.7)" }}>No players yet.</div> : null}
            {team.squad.map((p) => {
              const src = p.photoPath ? photos.get(p.photoPath) : undefined;
              const initials = p.fullName.split(/\s+/).map((w) => w[0] ?? "").slice(0, 2).join("").toUpperCase();
              return (
                <div key={p.auctionPlayerId} style={{ width: tileW, height: tileH, display: "flex", flexDirection: "column", borderRadius: 26, padding: 4, backgroundImage: `linear-gradient(160deg, ${c1}, ${rgba(c2, 0.9)})` }}>
                  <div style={{ width: tileW - 8, height: tileH - 8, display: "flex", flexDirection: "column", borderRadius: 22, overflow: "hidden", background: "#101014" }}>
                    <div style={{ width: tileW - 8, height: photoH, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", backgroundImage: `radial-gradient(85% 70% at 50% 100%, ${rgba(c1, 0.7)}, #121216 80%)` }}>
                      {src ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={src} width={tileW - 8} height={photoH} alt="" style={{ objectFit: "cover" }} />
                      ) : (
                        <div style={{ display: "flex", fontSize: Math.round(tileW / 3.2), fontWeight: 800, color: "rgba(255,255,255,0.3)" }}>{initials}</div>
                      )}
                      <div style={{ position: "absolute", left: 10, top: 10, display: "flex", padding: "4px 10px", borderRadius: 10, background: "rgba(0,0,0,0.6)", fontSize: 16, fontWeight: 800 }}>#{p.lotNo}</div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "10px 10px 0" }}>
                      <div style={{ display: "flex", fontSize: p.fullName.length > 16 ? 20 : 24, fontWeight: 800, textAlign: "center", lineHeight: 1.1, maxHeight: 54, overflow: "hidden" }}>{p.fullName}</div>
                      <div style={{ display: "flex", marginTop: 6, fontSize: 15, fontWeight: 600, letterSpacing: 2, color: "rgba(255,255,255,0.7)", textTransform: "uppercase" }}>{p.role}</div>
                      <div style={{ display: "flex", marginTop: 8, padding: "3px 14px", borderRadius: 999, background: rgba(c1, 0.85), fontSize: 18, fontWeight: 800 }}>{`${formatPoints(p.price)} ${m.unit}`}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14, marginTop: "auto" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={emblem} width={44} height={44} alt="" style={{ borderRadius: 10 }} />
            <div style={{ display: "flex", fontSize: 22, fontWeight: 600, letterSpacing: 6, color: "rgba(255,255,255,0.75)", textTransform: "uppercase" }}>{siteConfig.brandName || ""}</div>
          </div>
        </div>
      </div>
    ),
    {
      width: W,
      height: H,
      fonts: [
        { name: "Jakarta", data: black, weight: 800, style: "normal" },
        { name: "Jakarta", data: semi, weight: 600, style: "normal" },
      ],
    },
  );
  const headers = new Headers(image.headers);
  headers.set("Content-Disposition", `attachment; filename="${fileName(slug, `${team.shortName}-squad`, "png")}"`);
  headers.set("Cache-Control", "no-store");
  return new Response(image.body, { status: 200, headers });
}
