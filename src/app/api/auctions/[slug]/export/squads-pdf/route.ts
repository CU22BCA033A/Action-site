import { fileName, getExportModel } from "@/lib/export/model";
import { squadsPdf, teamSquadPdf } from "@/lib/export/pdf";

export const dynamic = "force-dynamic";

/** Squads as a styled PDF: every team, or one team with ?team=<id>. Public-safe data only. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const m = await getExportModel(slug);
  if (!m) return new Response("Not found", { status: 404 });
  const teamId = new URL(req.url).searchParams.get("team");
  const team = teamId ? m.teams.find((t) => t.id === teamId) : undefined;
  if (teamId && !team) return new Response("Not found", { status: 404 });
  const pdf = team ? await teamSquadPdf(m, team) : await squadsPdf(m);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName(slug, team ? `${team.shortName}-squad` : "squads", "pdf")}"`,
      "Cache-Control": "no-store",
    },
  });
}
