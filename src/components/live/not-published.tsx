import { Clock } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { getT } from "@/lib/i18n/server";
import { DraftPublishBar } from "./draft-publish";

/** Shown on the live room, projector and overlay links of an auction that is still a draft. */
export async function NotPublished({ name, startsAt }: { name: string; startsAt: string | null }) {
  const { t, locale } = await getT();
  return (
    <main id="main" className="mx-auto flex min-h-[70dvh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <span className="grid size-16 place-items-center rounded-full border border-[color-mix(in_srgb,var(--accent-edge)_55%,transparent)] bg-surface-2">
        <Clock className="size-7 text-accent-text" aria-hidden="true" />
      </span>
      <p className="mt-6 text-sm font-semibold text-muted">{name}</p>
      <h1 className="mt-2 text-3xl">{t("live.notPublishedTitle")}</h1>
      <p className="mt-3 text-muted">
        {startsAt ? t("live.notPublishedStarts", { date: formatDateTime(startsAt, locale) }) : t("live.notPublishedBody")}
      </p>
      <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <ButtonLink href="/" variant="primary" size="lg">{t("errors.goHome")}</ButtonLink>
        <ButtonLink href="/auctions" variant="secondary" size="lg">{t("errors.goAuctions")}</ButtonLink>
      </div>
    </main>
  );
}

/** The notice the admin sees while previewing a draft auction, with Publish now. */
export async function DraftPreviewNotice({ auctionId }: { auctionId: string }) {
  const { t } = await getT();
  return <DraftPublishBar auctionId={auctionId} text={t("live.draftPreview")} button={t("live.publishNow")} done={t("live.publishedNow")} />;
}
