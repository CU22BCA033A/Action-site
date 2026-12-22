import { fileName, getExportModel } from "@/lib/export/model";
import { resultsPdf } from "@/lib/export/pdf";

export const dynamic = "force-dynamic";

/** The sold list as a styled PDF. Public-safe data only. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const m = await getExportModel(slug);
  if (!m) return new Response("Not found", { status: 404 });
  const pdf = await resultsPdf(m);
  return new Response(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${fileName(slug, "results", "pdf")}"`, "Cache-Control": "no-store" },
  });
}
