import { AuctionAdminHeader } from "@/components/admin/auction-admin-header";
import { getAdminAuction } from "@/lib/admin/queries";
import { db } from "@/lib/db";

export default async function AuctionAdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await getAdminAuction(id);
  const waiting = (await db()<{ n: number }[]>`select count(*)::int n from app.contracts where auction_id = ${a.id} and status = 'requested'`)[0]?.n ?? 0;
  return (
    <>
      <AuctionAdminHeader auction={{ id: a.id, name: a.name, slug: a.slug, status: a.status, sportName: a.sportName, rehearsal: a.rehearsal, isPublic: a.isPublic }} contractRequests={waiting} />
      {children}
    </>
  );
}
