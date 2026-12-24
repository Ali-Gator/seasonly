/**
 * Compares a fresh eval run with the committed one: `node scripts/eval-drift.ts <fresh> <committed>`.
 * Prints the summary table to stdout, which the weekly workflow appends to its job summary, then
 * names each drifted metric on stderr and exits 1.
 *
 * {@link openspec/specs/analysis-eval/spec.md#requirement-the-weekly-run-fails-when-it-disagrees-with-the-committed-result}
 */
import fs from "node:fs";
import { fileURLToPath } from "node:url";

import { RATCHETED } from "../evals/gate.ts";

type Metric = keyof typeof RATCHETED | "passRate";
type MetricSet = Partial<Record<Metric, number | null>>;
type EvalResults = {
  mediapipe: string;
  counts: { photos: number };
  metrics?: MetricSet;
  holdout?: MetricSet;
};
type Drift = { metric: Metric; fresh: number | null; committed: number | null };

/** Only a ratcheted tuning metric drifts, at tolerance 0; the holdout and the pass rate are shown. */
export function evalDrift(
  fresh: EvalResults,
  committed: EvalResults,
): { table: string; drifted: Drift[] } {
  const ratcheted = Object.keys(RATCHETED) as Metric[];
  const compare = (set: "metrics" | "holdout", metric: Metric): Drift => ({
    metric,
    fresh: fresh[set]?.[metric] ?? null,
    committed: committed[set]?.[metric] ?? null,
  });
  const rows = (["metrics", "holdout"] as const).flatMap((set) =>
    [...ratcheted, "passRate" as const].map((metric) => {
      const { fresh: f, committed: c } = compare(set, metric);
      const delta = f === null || c === null ? "-" : (f - c).toFixed(4);
      return `| ${set === "metrics" ? "tuning" : "holdout"} | ${metric} | ${c ?? "-"} | ${f ?? "-"} | ${delta} |`;
    }),
  );
  return {
    table: [
      "## Eval weekly",
      "",
      `${fresh.counts.photos} photos, MediaPipe ${fresh.mediapipe}. A difference in a ratcheted tuning metric fails this job; the holdout and the pass rate are only shown.`,
      "",
      "| Set | Metric | Committed | This run | Delta |",
      "| --- | --- | --- | --- | --- |",
      ...rows,
    ].join("\n"),
    drifted: ratcheted.map((m) => compare("metrics", m)).filter((d) => d.fresh !== d.committed),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [fresh, committed] = process.argv.slice(2);
  if (!fresh || !committed)
    throw new Error("usage: node scripts/eval-drift.ts <fresh> <committed>");
  const read = (file: string): EvalResults => JSON.parse(fs.readFileSync(file, "utf8"));
  const { table, drifted } = evalDrift(read(fresh), read(committed));
  console.log(table);
  for (const d of drifted)
    console.error(
      `::error::${d.metric} drifted: ${d.fresh ?? "missing"} in this run, ${d.committed ?? "missing"} in the committed results`,
    );
  if (drifted.length > 0) process.exitCode = 1;
}
