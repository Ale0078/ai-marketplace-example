export interface ScoreRow {
  id: string;
  score: number;
}

// Renamed locals for readability; behaviour unchanged.
export function summarize(rows: ScoreRow[]) {
  return rows.map((row) => ({ id: row.id, score: row.score }));
}
