"use client";

import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setAuctionStatusAction } from "@/lib/admin/actions/auctions";

/**
 * The admin's preview notice on a draft auction's screens, with a one-tap
 * Publish now that opens the live room, projector and overlay for everyone.
 */
export function DraftPublishBar({ auctionId, text, button, done }: { auctionId: string; text: string; button: string; done: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [published, setPublished] = useState(false);
  if (published) {
    return (
      <p role="status" className="fixed inset-x-0 top-0 z-[60] mx-auto w-fit max-w-[calc(100%-1rem)] rounded-b-[var(--radius-sm)] bg-[#15803d] px-4 py-1.5 text-center text-xs font-bold text-white shadow-lg">
        {done}
      </p>
    );
  }
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-[60] mx-auto flex w-fit max-w-[calc(100%-1rem)] flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-b-[var(--radius-sm)] bg-[#b45309] px-3 py-1.5 text-center text-xs font-bold text-white shadow-lg">
      <span>{error ?? text}</span>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await setAuctionStatusAction({ auctionId, to: "scheduled" });
            if (r.ok) {
              setPublished(true);
              router.refresh();
            } else setError(r.error);
          })
        }
        className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-white px-3 text-[#7c2d12] hover:bg-[#fff7ed] disabled:opacity-60"
      >
        <Send className="size-3.5" aria-hidden="true" />
        {pending ? "…" : button}
      </button>
    </div>
  );
}
