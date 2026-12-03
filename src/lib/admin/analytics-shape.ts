// Pure helpers for turning raw SQL rows into chart-ready data (no database, easy to test).

export type Outcome = "in_book" | "general" | "not_found";
export type DailyRow = { day: string; outcome: Outcome; total: number };
export type DailyPoint = { day: string } & Record<Outcome, number>;

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** One point per day for the last `days` days ending at `today`, with zeros where nothing happened. */
export function fillDays(rows: DailyRow[], days: number, today: Date = new Date()): DailyPoint[] {
  const byDay = new Map<string, DailyPoint>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
    byDay.set(iso(d), { day: iso(d), in_book: 0, general: 0, not_found: 0 });
  }
  for (const r of rows) {
    const point = byDay.get(r.day);
    if (point) point[r.outcome] += r.total;
  }
  return [...byDay.values()];
}

/** Whole-number percentage, 0 when there is nothing to divide by. */
export function percent(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

/** Escapes LIKE wildcards so a search for "100%" or "a_b" matches those characters literally. */
export function likePattern(term: string): string {
  return `%${term.replace(/[\\%_]/g, (ch) => "\\" + ch)}%`;
}
