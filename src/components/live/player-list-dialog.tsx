"use client";

import { ListChecks, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  PlayersBrowser,
  type BrowserPlayer,
} from "@/components/auction/players-browser";
import { useI18n } from "@/components/i18n/i18n-provider";
import type { Snapshot } from "@/lib/live/types";

/**
 * The full player list inside the room, for spectators and team owners, so
 * nobody has to leave the live view or the bidding console to check who is
 * still to come, who is sold and who went unsold. Loaded fresh each time it opens.
 */
export function PlayerListButton({
  snapshot,
  className = "",
  compact = false,
  newTab = false,
}: {
  snapshot: Snapshot;
  className?: string;
  compact?: boolean;
  newTab?: boolean;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [players, setPlayers] = useState<BrowserPlayer[] | null>(null);
  const [error, setError] = useState(false);
  const slug = snapshot.auction.slug;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (!open) return;
    let alive = true;
    fetch(`/api/auctions/${slug}/players`, { cache: "no-store" })
      .then((r) =>
        r.ok
          ? (r.json() as Promise<BrowserPlayer[]>)
          : Promise.reject(new Error(String(r.status))),
      )
      .then((rows) => alive && setPlayers(rows))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [open, slug]);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(false);
          setOpen(true);
        }}
        className={className}
        aria-haspopup="dialog"
        title={t("live.playerList")}
      >
        <ListChecks className="size-4 shrink-0" aria-hidden="true" />
        <span className={compact ? "sr-only" : "max-sm:sr-only"}>
          {t("live.playerList")}
        </span>
      </button>
      <dialog
        ref={ref}
        aria-label={t("live.playerList")}
        onCancel={(e) => {
          e.preventDefault();
          setOpen(false);
        }}
        onClick={(e) => {
          if (e.target === ref.current) setOpen(false);
        }}
        className="room-type m-auto h-[min(92dvh,56rem)] w-[min(96vw,72rem)] max-h-none max-w-none overflow-hidden rounded-[1.5rem] border border-line-strong bg-bg p-0 text-text backdrop:bg-[var(--overlay)]"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center gap-3 border-b border-line px-5 py-3">
            <h2 className="min-w-0 flex-1 truncate text-lg font-extrabold">
              {t("live.playerList")}: {snapshot.auction.name}
            </h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("common.close")}
              className="inline-flex size-11 items-center justify-center rounded-[0.7rem] border border-line hover:border-line-strong"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            {error ? (
              <p role="alert" className="text-danger">
                {t("live.playerListError")}
              </p>
            ) : players === null ? (
              <p className="text-muted" aria-live="polite">
                {t("common.loading")}
              </p>
            ) : open ? (
              <PlayersBrowser
                players={players}
                newTab={newTab}
                config={snapshot.auction.sportConfig}
                teams={snapshot.teams.map((x) => ({
                  id: x.id,
                  name: x.name,
                  shortName: x.shortName,
                  logoPath: x.logoPath,
                  primaryColor: x.primaryColor,
                }))}
              />
            ) : null}
          </div>
        </div>
      </dialog>
    </>
  );
}
