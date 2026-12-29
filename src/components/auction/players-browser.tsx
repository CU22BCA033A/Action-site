"use client";

import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { useI18n } from "@/components/i18n/i18n-provider";
import { Input, Select, SelectWrap } from "@/components/ui/field";
import { formatPoints } from "@/lib/format";
import type { SportConfig } from "@/lib/sports/config";
import { cappedText } from "@/components/live/bits";
import { PlayerAvatar, RoleChip, TeamMark } from "./identity";

export type BrowserPlayer = {
  id: string;
  lotNo: number;
  fullName: string;
  photoPath: string | null;
  roleKey: string;
  subRole: string | null;
  category: string | null;
  nationalityGroup: "domestic" | "overseas";
  playerType?: string | null;
  capped?: boolean | null;
  status: string;
  basePrice: number;
  soldPrice: number | null;
  soldToTeamId: string | null;
  setName: string;
};

type Team = {
  id: string;
  name: string;
  shortName: string;
  logoPath: string | null;
  primaryColor: string;
};

/**
 * Filterable player list in player-number order. The filters come from
 * the sport configuration, never from code.
 */
export function PlayersBrowser({
  players,
  config,
  teams,
  newTab = false,
}: {
  players: BrowserPlayer[];
  config: SportConfig;
  teams: Team[];
  newTab?: boolean;
}) {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  // Quick filter: all, sold (retained counts as sold) or unsold players.
  const [group, setGroup] = useState<"" | "sold" | "unsold">("");
  const ids = { q: useId(), role: useId(), status: useId(), category: useId() };
  const teamMap = useMemo(
    () => new Map(teams.map((tm) => [tm.id, tm])),
    [teams],
  );
  const roles = config.roles.filter((r) => !r.hidden);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return players.filter(
      (p) =>
        (!needle ||
          p.fullName.toLowerCase().includes(needle) ||
          String(p.lotNo).includes(needle)) &&
        (!role || p.roleKey === role) &&
        (!status || p.status === status) &&
        (!group ||
          (group === "sold"
            ? p.status === "sold" || p.status === "retained"
            : p.status === "unsold")) &&
        (!category || p.category === category),
    );
  }, [players, q, role, status, group, category]);
  const soldCount = players.filter(
    (p) => p.status === "sold" || p.status === "retained",
  ).length;
  const unsoldCount = players.filter((p) => p.status === "unsold").length;

  // One list in player-number order (owner request); each card shows its role.
  const ordered = [...filtered].sort((a, b) => a.lotNo - b.lotNo);
  const roleOf = (key: string) => {
    const index = config.roles.findIndex((r) => r.key === key);
    return { role: config.roles[index], index: Math.max(index, 0) };
  };

  return (
    <div>
      <div
        role="group"
        aria-label={t("auction.quickFilter")}
        className="mb-3 flex flex-wrap gap-2"
      >
        {(
          [
            {
              key: "",
              label: t("auction.allPlayers"),
              n: players.length,
              on: "border-accent bg-[color-mix(in_srgb,var(--accent)_18%,transparent)] text-text",
            },
            {
              key: "sold",
              label: t("auction.soldPlayers"),
              n: soldCount,
              on: "border-[#22c55e] bg-[color-mix(in_srgb,#22c55e_16%,transparent)] text-text",
            },
            {
              key: "unsold",
              label: t("auction.unsoldPlayers"),
              n: unsoldCount,
              on: "border-[#ef4444] bg-[color-mix(in_srgb,#ef4444_14%,transparent)] text-text",
            },
          ] as const
        ).map((b) => (
          <button
            key={b.key || "all"}
            type="button"
            aria-pressed={group === b.key}
            onClick={() => {
              setGroup(b.key);
              if (b.key) setStatus("");
            }}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${group === b.key ? b.on : "border-line bg-surface text-muted hover:border-line-strong hover:text-text"}`}
          >
            {b.label}
            <span className="num rounded-full bg-black/25 px-2 py-0.5 text-xs font-bold">
              {b.n}
            </span>
          </button>
        ))}
      </div>
      <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={ids.q} className="text-sm font-semibold">
            {t("auction.searchPlayers")}
          </label>
          <Input
            id={ids.q}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={ids.role} className="text-sm font-semibold">
            {t("auction.filterRole")}
          </label>
          <SelectWrap>
            <Select
              id={ids.role}
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="">{t("auction.anyRole")}</option>
              {roles.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label}
                </option>
              ))}
            </Select>
          </SelectWrap>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={ids.status} className="text-sm font-semibold">
            {t("auction.filterStatus")}
          </label>
          <SelectWrap>
            <Select
              id={ids.status}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setGroup("");
              }}
            >
              <option value="">{t("auction.anyStatus")}</option>
              {(
                ["pool", "on_floor", "sold", "unsold", "retained"] as const
              ).map((s) => (
                <option key={s} value={s}>
                  {t(`playerStatus.${s}`)}
                </option>
              ))}
            </Select>
          </SelectWrap>
        </div>
        {config.categories.length ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.category} className="text-sm font-semibold">
              {t("auction.filterCategory")}
            </label>
            <SelectWrap>
              <Select
                id={ids.category}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">{t("auction.anyCategory")}</option>
                {config.categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </SelectWrap>
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p role="status" aria-live="polite" className="text-sm text-muted">
          {filtered.length === 1 ? t("auction.showingOne") : t("auction.showing", { n: filtered.length })}
        </p>
        <ul
          className="num flex flex-wrap gap-2 text-xs"
          aria-label={t("auction.filterStatus")}
        >
          {[
            {
              label: t("playerStatus.on_floor"),
              n: players.filter((p) => p.status === "on_floor").length,
              dot: "bg-accent",
            },
            {
              label: t("playerStatus.pool"),
              n: players.filter((p) => p.status === "pool").length,
              dot: "bg-royal-light",
            },
            {
              label: t("playerStatus.sold"),
              n: players.filter(
                (p) => p.status === "sold" || p.status === "retained",
              ).length,
              dot: "bg-remaining",
            },
            {
              label: t("playerStatus.unsold"),
              n: players.filter((p) => p.status === "unsold").length,
              dot: "bg-unsold",
            },
          ].map((c) => (
            <li
              key={c.label}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-muted"
            >
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full ${c.dot}`}
              />
              {c.label} <span className="font-semibold text-text">{c.n}</span>
            </li>
          ))}
        </ul>
      </div>

      {ordered.length === 0 ? (
        <p className="mt-6 rounded-[var(--radius-md)] border border-dashed border-line-strong p-8 text-center text-muted">
          {t("auction.noMatches")}
        </p>
      ) : (
        <div className="mt-4">
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2 xl:grid-cols-3">
            {ordered.map((p) => {
              const r = roleOf(p.roleKey);
              const team = p.soldToTeamId
                ? teamMap.get(p.soldToTeamId)
                : undefined;
              const done = p.status === "sold" || p.status === "retained";
              return (
                <li
                  key={p.id}
                  className={`card relative flex items-center gap-3 p-3 ${p.status === "on_floor" ? "!border-[color-mix(in_srgb,var(--accent)_50%,transparent)] glow-gold" : ""}`}
                >
                  <div className="relative shrink-0">
                    <PlayerAvatar
                      name={p.fullName}
                      photoPath={p.photoPath}
                      size={72}
                      className="rounded-[var(--radius-sm)]"
                    />
                    <span className="num absolute -left-2 -top-2 inline-flex min-w-7 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--gold-from)_60%,transparent)] bg-[linear-gradient(180deg,var(--gold-from),var(--gold-to))] px-1.5 py-0.5 text-xs font-bold text-accent-ink shadow-[0_4px_10px_-4px_rgb(0_0_0/0.8)]">
                      <span className="sr-only">{t("auction.playerNo")} </span>
                      {p.lotNo}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2">
                      <Link
                        href={`/players/${p.id}`}
                        target={newTab ? "_blank" : undefined}
                        className="truncate font-bold hover:underline"
                      >
                        {p.fullName}
                      </Link>
                    </p>
                    <div className="mt-1">
                      <RoleChip
                        size="sm"
                        label={r.role?.label ?? p.roleKey}
                        index={r.index}
                        icon={r.role?.icon}
                      />
                    </div>
                    <p className="truncate text-xs text-muted">
                      {[
                        p.subRole,
                        p.playerType,
                        cappedText(t, p.capped),
                        p.category,
                        p.setName,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold">
                      {team ? (
                        <TeamMark
                          team={team}
                          size={18}
                          className="rounded-[2px]"
                        />
                      ) : null}
                      <span
                        className={
                          done
                            ? "text-remaining"
                            : p.status === "unsold"
                              ? "text-unsold"
                              : p.status === "on_floor"
                                ? "text-accent-text"
                                : "text-royal-light"
                        }
                      >
                        {team
                          ? team.name
                          : t(`playerStatus.${p.status as "pool"}`)}
                      </span>
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="num text-base font-bold text-accent-text">
                      {formatPoints(done ? (p.soldPrice ?? 0) : p.basePrice)}
                    </p>
                    <p className="text-xs text-muted">
                      {done ? t("auction.soldPrice") : t("auction.base")}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
