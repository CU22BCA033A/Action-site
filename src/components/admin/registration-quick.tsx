"use client";

import { Inbox, Lock, LockOpen } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { setRegistrationNowAction } from "@/lib/admin/actions/registrations";
import { useAdminAction } from "./use-admin-action";

/**
 * "Accepting responses" bar for the player registration form: whether it is
 * open right now, one-tap Open now / Close now, and the responses waiting.
 */
export function RegistrationQuick({
  auctionId,
  openNow,
  responses,
  waiting,
  responsesHref,
}: {
  auctionId: string;
  openNow: boolean;
  responses: number;
  waiting: number;
  responsesHref: string;
}) {
  const toggle = useAdminAction(setRegistrationNowAction);
  // Flip the moment it is tapped; the server's answer confirms it, or puts it back on error.
  const [wanted, setWanted] = useState<boolean | null>(null);
  const shownOpen = wanted ?? openNow;
  const flip = (open: boolean) => {
    setWanted(open);
    toggle.run({ auctionId, open }, () => setWanted(null));
  };
  return (
    <div className="@container rounded-[var(--radius-md)] border border-line bg-surface-2 p-4">
      <div className="flex flex-col gap-3 @[34rem]:flex-row @[34rem]:items-center @[34rem]:justify-between">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          Accepting responses
          <Badge tone={shownOpen ? "sold" : "neutral"}>{shownOpen ? "Open" : "Closed"}</Badge>
        </p>
        <p className="mt-1 text-sm text-muted" aria-live="polite">
          {toggle.result ? (toggle.result.ok ? toggle.result.message : toggle.result.error) : shownOpen ? "Players can fill in the form now." : "The form shows a closed message to players."}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {shownOpen ? (
          <Button variant="danger" disabled={toggle.pending} onClick={() => flip(false)} icon={<Lock className="size-4" aria-hidden="true" />}>
            Close now
          </Button>
        ) : (
          <Button variant="primary" disabled={toggle.pending} onClick={() => flip(true)} icon={<LockOpen className="size-4" aria-hidden="true" />}>
            Open now
          </Button>
        )}
        <Link
          href={responsesHref}
          className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-line-strong px-4 text-sm font-semibold hover:border-accent-edge"
        >
          <Inbox className="size-4" aria-hidden="true" />
          <span className="whitespace-nowrap">Responses</span> <span className="num">{responses}</span>
          {waiting ? <span className="num whitespace-nowrap rounded-full bg-[color-mix(in_srgb,var(--accent)_20%,transparent)] px-2 text-xs text-accent-text">{waiting} to review</span> : null}
        </Link>
      </div>
      </div>
    </div>
  );
}
