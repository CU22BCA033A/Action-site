import { notFound } from "next/navigation";
import { AuctionTabs, AuctionTopBar } from "@/components/live/auction-chrome";
import { LiveProvider } from "@/components/live/live-provider";
import { DraftPreviewNotice, NotPublished } from "@/components/live/not-published";
import { getPublicSnapshot, getUnpublishedAuction } from "@/lib/data/public";

export default async function AuctionLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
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
      <AuctionTopBar />
      <AuctionTabs slug={slug} />
      {preview ? <DraftPreviewNotice auctionId={snapshot.auction.id} /> : null}
      {children}
    </LiveProvider>
  );
}
