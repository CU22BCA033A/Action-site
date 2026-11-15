import { notFound } from "next/navigation";
import { ForceDark } from "@/components/live/force-dark";
import { LiveProvider } from "@/components/live/live-provider";
import { DraftPreviewNotice, NotPublished } from "@/components/live/not-published";
import { getPublicSnapshot, getUnpublishedAuction } from "@/lib/data/public";

/** Projector and overlay views: no site chrome, no banners, no controls. */
export default async function BareAuctionLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const snapshot = await getPublicSnapshot(slug);
  if (!snapshot) {
    const draft = await getUnpublishedAuction(slug);
    if (!draft) notFound();
    return <NotPublished name={draft.name} startsAt={draft.startsAt} />;
  }
  const preview = snapshot.auction.status === "draft";
  return (
    <LiveProvider initial={snapshot} snapshotUrl={`/api/auctions/${slug}/snapshot`}>
      <ForceDark />
      {preview ? <DraftPreviewNotice auctionId={snapshot.auction.id} /> : null}
      {children}
    </LiveProvider>
  );
}
