"use client";

import { FileSignature } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/components/i18n/i18n-provider";
import { buttonClass } from "@/components/ui/button";

/** "Request contract" on a player's profile, for the signed-in team owner. The database checks everything. */
export function RequestContract({ teamName, auctionPlayerId, initialSent }: { teamName: string; auctionPlayerId: string; initialSent: boolean }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(initialSent ? { ok: true, text: t("contract.requested") } : null);
  const sent = Boolean(msg?.ok);

  async function send() {
    if (busy || sent) return;
    setBusy(true);
    try {
      const res = await fetch("/api/manager/contract", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "request", auctionPlayerId }) });
      const r = (await res.json()) as { ok: boolean; code: string; message: string };
      setMsg({ ok: r.ok, text: r.ok ? t("contract.requested") : r.message || t("errors.generic") });
    } catch {
      setMsg({ ok: false, text: t("errors.network") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card mt-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <p className="min-w-0 flex-1 text-sm text-muted">{t("contract.requestHint", { team: teamName })}</p>
      <button type="button" onClick={send} disabled={busy || sent} aria-busy={busy || undefined} className={buttonClass("primary", "md", "shrink-0")}>
        <FileSignature className="size-5" aria-hidden="true" />
        {busy ? t("contract.sending") : t("contract.request")}
      </button>
      {msg ? (
        <p role="status" className={`text-sm font-semibold sm:basis-full ${msg.ok ? "text-remaining" : "text-danger"}`}>
          {msg.text}
        </p>
      ) : null}
    </div>
  );
}
