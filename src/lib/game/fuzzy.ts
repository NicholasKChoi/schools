import "server-only";

/** Optimal-string-alignment distance: insert, delete, substitute or swap adjacent characters, each cost 1. */
export function editDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => {
    const row = new Array<number>(b.length + 1).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/** An answer's normalizeAnswer key, and the length of its typedAnswer form. */
export type ClosenessForm = { key: string; typedLength: number };

/** Edits allowed between two answers, by the shorter typed length: none under 4, one under 8, else two. */
export function maxEdits(a: ClosenessForm, b: ClosenessForm): number {
  const shorter = Math.min(a.typedLength, b.typedLength);
  if (shorter < 4) return 0;
  return shorter < 8 ? 1 : 2;
}

export function isClose(a: ClosenessForm, b: ClosenessForm): boolean {
  const allowed = maxEdits(a, b);
  return a.key !== b.key && allowed > 0 && editDistance(a.key, b.key) <= allowed;
}
