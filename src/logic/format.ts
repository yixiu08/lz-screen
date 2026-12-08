/** Grouped integer, stable across runtimes (the 2017 code used the host locale). */
export function formatScore(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Math.round(value).toLocaleString('en-US');
}

/**
 * Keep at most `max` characters. Over-long names become `max - 1` chars plus an ellipsis,
 * matching the old `_setNameIndex` rule, but counted in Unicode code points.
 */
export function truncateName(name: string, max: number): string {
  const chars = Array.from(name ?? '');
  if (max < 1) return '';
  if (chars.length > max) return chars.slice(0, Math.max(0, max - 1)).join('') + '...';
  return chars.join('');
}
