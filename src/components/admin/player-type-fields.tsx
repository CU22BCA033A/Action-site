"use client";

/**
 * Player type (from the auction's own list, Student and Staff by default) and
 * capped or uncapped, as two rows of choice chips. Both are optional; picking
 * the chosen option again clears it.
 */
export function PlayerTypeFields({
  idPrefix,
  types,
  playerType,
  onPlayerType,
  capped,
  onCapped,
  error,
}: {
  idPrefix: string;
  types: string[];
  playerType: string;
  onPlayerType: (v: string) => void;
  capped: boolean | null;
  onCapped: (v: boolean | null) => void;
  error?: string;
}) {
  // Keep a type the player already has even if it was later removed from the list.
  const options = playerType && !types.includes(playerType) ? [...types, playerType] : types;
  return (
    <>
      {options.length ? (
        <ChoiceRow
          name={`${idPrefix}-playerType`}
          legend="Player type"
          options={options.map((t) => ({ value: t, label: t }))}
          value={playerType}
          onChange={onPlayerType}
          error={error}
        />
      ) : null}
      <ChoiceRow
        name={`${idPrefix}-capped`}
        legend="Capped or uncapped"
        options={[
          { value: "capped", label: "Capped" },
          { value: "uncapped", label: "Uncapped" },
        ]}
        value={capped === null ? "" : capped ? "capped" : "uncapped"}
        onChange={(v) => onCapped(v === "" ? null : v === "capped")}
      />
    </>
  );
}

/** Radio buttons styled as chips, plus a "Not set" option so the choice stays optional. */
export function ChoiceRow({
  name,
  legend,
  options,
  value,
  onChange,
  error,
  noneLabel = "Not set",
  optionalLabel = "Optional",
}: {
  name: string;
  legend: string;
  options: { value: string; label: string }[];
  value: string;
  onChange?: (v: string) => void;
  error?: string;
  noneLabel?: string;
  optionalLabel?: string;
}) {
  const all = [...options, { value: "", label: noneLabel }];
  return (
    <fieldset aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="mb-1.5 text-sm font-semibold">
        {legend} <span className="font-normal text-faint">{optionalLabel}</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {all.map((o) => (
          <label
            key={o.value || "none"}
            className="relative inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line-strong bg-surface-2 px-4 text-sm font-semibold text-muted transition-colors has-[:checked]:border-accent has-[:checked]:bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] has-[:checked]:text-text has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus"
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              {...(onChange ? { checked: value === o.value, onChange: () => onChange(o.value) } : { defaultChecked: value === o.value })}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
      {error ? (
        <p id={`${name}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
