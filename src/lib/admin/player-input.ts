import { z } from "zod";
import type { SportConfig } from "@/lib/sports/config";

/** Player fields as entered by the admin, the CSV import or a registration. */
export const playerInputSchema = z.object({
  fullName: z.string().trim().min(2, "Use at least 2 characters.").max(80, "Use at most 80 characters."),
  roleKey: z.string().trim().min(1, "Choose a role."),
  subRole: z.string().trim().max(40).optional().transform((v) => (v ? v : null)),
  category: z.string().trim().max(24).optional().transform((v) => (v ? v : null)),
  tags: z.array(z.string().trim().min(1).max(24)).max(10).default([]),
  /** No longer shown or entered anywhere (migration 0010); kept so older data and exports still load. */
  nationalityGroup: z.enum(["domestic", "overseas"]).default("domestic"),
  /** Capped (true) or uncapped (false); null when not set. */
  capped: z.boolean().nullable().default(null),
  /** Optional label from the auction's own list, for example Student or Faculty. */
  playerType: z.string().trim().max(40, "Keep the type under 40 characters.").optional().nullable().transform((v) => (v ? v : null)),
  stats: z.record(z.string(), z.number().finite().min(0, "Stats cannot be negative.").max(1_000_000)).default({}),
  bioShort: z.string().trim().max(160, "Keep the bio under 160 characters.").default(""),
  dateOfBirth: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && Date.parse(v) < Date.now() && Date.parse(v) > Date.parse("1920-01-01")), "Enter a real date as YYYY-MM-DD."),
  guardianConsent: z.boolean().nullable().default(null),
});
export type PlayerInput = z.output<typeof playerInputSchema>;

export function isUnder18(dob: string | null, today = new Date()): boolean {
  if (!dob) return false;
  const d = new Date(dob);
  const eighteen = new Date(d.getFullYear() + 18, d.getMonth(), d.getDate());
  return eighteen > today;
}

/** Checks the values that depend on the sport's configuration. */
export function sportProblems(config: SportConfig, p: PlayerInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const role = config.roles.find((r) => r.key === p.roleKey);
  if (!role) errors.roleKey = "Choose one of this sport's roles.";
  else if (p.subRole && !role.subRoles.includes(p.subRole)) errors.subRole = role.subRoles.length ? `Use one of: ${role.subRoles.join(", ")}.` : "This role has no sub-roles.";
  if (p.category && !config.categories.includes(p.category)) errors.category = config.categories.length ? `Use one of: ${config.categories.join(", ")}.` : "This sport has no categories.";
  const statKeys = new Set(config.statFields.map((s) => s.key));
  for (const key of Object.keys(p.stats)) if (!statKeys.has(key)) errors.stats = `Unknown stat "${key}".`;
  for (const s of config.statFields) {
    const v = p.stats[s.key];
    if (v !== undefined && s.kind === "integer" && !Number.isInteger(v)) errors[`stats.${s.key}`] = `${s.label} must be a whole number.`;
  }
  for (const tag of p.tags) if (config.tags.length && !config.tags.includes(tag)) errors.tags = `Use tags from: ${config.tags.join(", ")}.`;
  return errors;
}

/** The player type must be one of the auction's types (when it has any). */
export function playerTypeProblem(types: string[], value: string | null): string | null {
  if (!value) return null;
  if (!types.length) return "This auction has no player types. Add them in Settings first.";
  return types.some((t) => t.toLowerCase() === value.toLowerCase()) ? null : `Use one of: ${types.join(", ")}.`;
}

/** Map a CSV header cell to a field: accepts spaces, dashes and case. */
export function normaliseHeader(h: string) {
  return h.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

export const CSV_BASE_COLUMNS = [
  "player_number",
  "full_name",
  "role",
  "sub_role",
  "category",
  "player_type",
  "capped",
  "tags",
  "base_price",
  "set_name",
  "set_order",
  "bio",
  "date_of_birth",
  "guardian_consent",
] as const;

export function csvTemplateHeader(config: SportConfig): string[] {
  return [...CSV_BASE_COLUMNS, ...config.statFields.map((s) => s.key)];
}

/** One example row built from the sport's own roles, so the template always validates. */
export function csvTemplateExample(config: SportConfig): string[] {
  const role = config.roles.find((r) => !r.hidden) ?? config.roles[0]!;
  return [
    "1",
    "Example Player",
    role.key,
    role.subRoles[0] ?? "",
    config.categories[0] ?? "",
    "",
    "uncapped",
    "",
    "",
    "Main",
    "1",
    "Short bio, up to 160 characters",
    "",
    "",
    ...config.statFields.map(() => "0"),
  ];
}

export type CsvRowResult = {
  line: number;
  ok: boolean;
  errors: string[];
  value?: PlayerInput & { basePrice: number | null; setName: string; setOrder: number; lotNo: number | null };
};

const yes = new Set(["yes", "y", "true", "1"]);

/** Field names as the CSV columns call them, for error messages. */
const COLUMN_NAME: Record<string, string> = {
  fullName: "full_name",
  roleKey: "role",
  subRole: "sub_role",
  playerType: "player_type",
  capped: "capped",
  bioShort: "bio",
  dateOfBirth: "date_of_birth",
  guardianConsent: "guardian_consent",
};
const columnOf = (path: string) => COLUMN_NAME[path.split(".")[0] ?? ""] ?? path;

/** Validates parsed CSV rows. Line numbers count the header as line 1. */
export function validateCsvRows(rows: string[][], config: SportConfig, playerTypes: string[] = []): { header: string[]; results: CsvRowResult[]; headerErrors: string[] } {
  const [rawHeader, ...body] = rows;
  const header = (rawHeader ?? []).map(normaliseHeader);
  const headerErrors: string[] = [];
  for (const required of ["full_name", "role"]) if (!header.includes(required)) headerErrors.push(`Missing column "${required}".`);
  // "nationality" is accepted and ignored so CSV files made before 0010 still import.
  const allowed = new Set<string>([...CSV_BASE_COLUMNS, "nationality", ...config.statFields.map((s) => s.key)]);
  for (const h of header) if (h && !allowed.has(h)) headerErrors.push(`Unknown column "${h}".`);
  if (body.length > 1000) headerErrors.push("Import at most 1,000 players at a time.");
  if (headerErrors.length) return { header, results: [], headerErrors };

  const col = (row: string[], name: string) => {
    const i = header.indexOf(name);
    return i >= 0 ? (row[i] ?? "").trim() : "";
  };

  const seenNumbers = new Map<number, number>();
  const results = body.map((row, idx): CsvRowResult => {
    const line = idx + 2;
    const errors: string[] = [];
    const roleCell = col(row, "role");
    const role = config.roles.find((r) => r.key === roleCell.toLowerCase() || r.label.toLowerCase() === roleCell.toLowerCase());
    const stats: Record<string, number> = {};
    for (const s of config.statFields) {
      const raw = col(row, s.key);
      if (raw === "") continue;
      const n = Number(raw);
      if (!Number.isFinite(n)) errors.push(`${s.label}: "${raw}" is not a number.`);
      else stats[s.key] = n;
    }
    const cappedRaw = col(row, "capped").toLowerCase();
    const capped = cappedRaw === "" ? null : ["capped", "yes", "y", "true", "1"].includes(cappedRaw) ? true : ["uncapped", "no", "n", "false", "0"].includes(cappedRaw) ? false : undefined;
    if (capped === undefined) errors.push(`capped: use "capped" or "uncapped" (or leave it empty), not "${cappedRaw}".`);
    const parsed = playerInputSchema.safeParse({
      fullName: col(row, "full_name"),
      roleKey: role?.key ?? roleCell,
      subRole: col(row, "sub_role") ? (role?.subRoles.find((s) => s.toLowerCase() === col(row, "sub_role").toLowerCase()) ?? col(row, "sub_role")) : undefined,
      category: col(row, "category").toUpperCase() || undefined,
      tags: col(row, "tags") ? col(row, "tags").split(/[;|]/).map((t) => t.trim()).filter(Boolean) : [],
      capped: capped ?? null,
      playerType: (() => {
        const raw = col(row, "player_type");
        return raw ? (playerTypes.find((t) => t.toLowerCase() === raw.toLowerCase()) ?? raw) : null;
      })(),
      stats,
      bioShort: col(row, "bio"),
      dateOfBirth: col(row, "date_of_birth") || undefined,
      guardianConsent: col(row, "guardian_consent") ? yes.has(col(row, "guardian_consent").toLowerCase()) : null,
    });
    if (!parsed.success) for (const i of parsed.error.issues) errors.push(`${columnOf(i.path.join(".")) || "row"}: ${i.message}`);
    const basePriceRaw = col(row, "base_price");
    const basePrice = basePriceRaw === "" ? null : Number(basePriceRaw);
    if (basePrice !== null && (!Number.isInteger(basePrice) || basePrice < 0)) errors.push("base_price must be a whole number of zero or more.");
    const setOrderRaw = col(row, "set_order");
    const setOrder = setOrderRaw === "" ? 1 : Number(setOrderRaw);
    if (!Number.isInteger(setOrder) || setOrder < 0) errors.push("set_order must be a whole number.");
    const lotRaw = col(row, "player_number").replace(/^#/, "");
    const lotNo = lotRaw === "" ? null : Number(lotRaw);
    if (lotNo !== null && (!Number.isInteger(lotNo) || lotNo < 1 || lotNo > 99999)) errors.push("player_number must be a whole number from 1 to 99999.");
    else if (lotNo !== null) {
      const first = seenNumbers.get(lotNo);
      if (first) errors.push(`player_number ${lotNo} is also used on line ${first}.`);
      else seenNumbers.set(lotNo, line);
    }
    const setName = col(row, "set_name") || "Main";
    if (setName.length > 40) errors.push("set_name is longer than 40 characters.");
    if (parsed.success) {
      const sp = sportProblems(config, parsed.data);
      for (const [k, m] of Object.entries(sp)) errors.push(`${columnOf(k)}: ${m}`);
      const tp = playerTypeProblem(playerTypes, parsed.data.playerType);
      if (tp) errors.push(`player_type: ${tp}`);
      if (isUnder18(parsed.data.dateOfBirth) && !parsed.data.guardianConsent) errors.push("Under 18: set guardian_consent to yes once a guardian has agreed.");
    }
    return errors.length || !parsed.success
      ? { line, ok: false, errors }
      : { line, ok: true, errors: [], value: { ...parsed.data, basePrice, setName, setOrder, lotNo } };
  });
  return { header, results, headerErrors };
}
