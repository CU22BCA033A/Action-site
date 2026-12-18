/** Panel with small square corner nodes: the "HUD" frame from the portfolio site. */
export function HudCorners() {
  return (
    <>
      <span className="hud-c -left-[4px] -top-[4px]" aria-hidden="true" />
      <span className="hud-c -right-[4px] -top-[4px]" aria-hidden="true" />
      <span className="hud-c -bottom-[4px] -left-[4px]" aria-hidden="true" />
      <span className="hud-c -bottom-[4px] -right-[4px]" aria-hidden="true" />
    </>
  );
}
