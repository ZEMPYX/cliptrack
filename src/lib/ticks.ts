/** Picks about five evenly spaced, round axis ticks (0, 500K, 1M…) that cover `max`. */
export function niceTicks(max: number): number[] {
  if (max <= 0) return [0, 2, 4, 6, 8, 10];
  const rough = max / 5;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * pow >= rough)! * pow;
  const top = Math.ceil(max / step) * step;
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
}
