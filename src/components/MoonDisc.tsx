/** Draws the moon's lit part for a phase (0 new, 0.5 full), as seen from the north. */
export function MoonDisc({ phase, className }: { phase: number; className?: string }) {
  const r = 48;
  const waxing = phase < 0.5;
  const rx = (Math.abs(Math.cos(2 * Math.PI * phase)) * r).toFixed(2);
  const crescent = phase < 0.25 || phase > 0.75;
  // Outer edge: the lit limb. Inner edge: the terminator, an ellipse arc back to the top.
  const outerSweep = waxing ? 1 : 0;
  const innerSweep = waxing ? (crescent ? 0 : 1) : crescent ? 1 : 0;
  const d = `M50 2 A${r} ${r} 0 0 ${outerSweep} 50 98 A${rx} ${r} 0 0 ${innerSweep} 50 2 Z`;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <circle cx="50" cy="50" r={r} className="fill-muted stroke-border" strokeWidth="1" />
      <path d={d} className="fill-primary" />
    </svg>
  );
}
