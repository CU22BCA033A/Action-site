import { getAuctionIdBySlug, listBrowserPlayers } from "@/lib/data/public";

export const dynamic = "force-dynamic";

/** Every public player in the auction, for the in-room player list (spectators and team owners). */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = await getAuctionIdBySlug(slug);
  if (!a) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json(await listBrowserPlayers(a.id), { headers: { "Cache-Control": "no-store" } });
}
