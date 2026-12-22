"use client";

import { Check, FileSignature, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/components/i18n/i18n-provider";
import { buttonClass } from "@/components/ui/button";

/**
 * "Request contract" on a player's profile, for the signed-in team owner.
 * The answer shows as a short popup message; the database checks everything.
 */
export function RequestContract({ teamName, auctionPlayerId, initialSent }: { teamName: string; auctionPlayerId: string; initialSent: boolean }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(initialSent);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const show = (ok: boolean, text: string) => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ ok, text });
    timer.current = setTimeout(() => setToast(null), 5000);
  };

  async function send() {
    if (busy || sent) return;
    setBusy(true);
    try {
      const res = await fetch("/api/manager/contract", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "request", auctionPlayerId }) });
      const r = (await res.json()) as { ok: boolean; code: string; message: string };
      if (r.ok) setSent(true);
      show(r.ok, r.ok ? t("contract.requested") : r.message || t("errors.generic"));
    } catch {
      show(false, t("errors.network"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={send}
        disabled={busy || sent}
        aria-busy={busy || undefined}
        title={t("contract.requestHint", { team: teamName })}
        className={buttonClass("primary", "md", "mt-6")}
      >
        {sent ? <Check className="size-5" aria-hidden="true" /> : <FileSignature className="size-5" aria-hidden="true" />}
        {busy ? t("contract.sending") : sent ? t("contract.requestedShort") : t("contract.request")}
      </button>
      {toast
        ? createPortal(
            <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[95] flex justify-center px-4">
              <p
                role={toast.ok ? "status" : "alert"}
                className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-[1rem] border bg-surface px-5 py-3 text-sm font-bold shadow-[0_18px_40px_-12px_rgb(0_0_0/0.6)] ${toast.ok ? "border-sold text-remaining" : "border-danger text-danger"}`}
              >
                {toast.ok ? <Check className="size-5 shrink-0" aria-hidden="true" /> : <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />}
                {toast.text}
              </p>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
