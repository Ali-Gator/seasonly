import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";

import { evalDrift } from "../eval-drift.ts";

const TUNING = {
  agreement: 0.5733,
  accuracy: 0.1765,
  falseRejectRate: 0.2269,
  catchRate: 0.9167,
  passRate: 0.6761,
};
const HOLDOUT = {
  agreement: 0.55,
  accuracy: 0.0588,
  falseRejectRate: 0.2941,
  catchRate: 0.8611,
  passRate: 0.6316,
};
const results = (tuning: object = {}, holdout: object = {}) => ({
  mediapipe: "1.0.1",
  counts: { photos: 180 },
  metrics: { ...TUNING, ...tuning },
  holdout: { ...HOLDOUT, ...holdout },
});

describe("evalDrift", () => {
  /** {@link openspec/specs/analysis-eval/spec.md#scenario-the-fresh-run-agrees} */
  it("passes when the ratcheted metrics agree, and shows the pass rate's difference", () => {
    const { table, drifted } = evalDrift(results({ passRate: 0.6831 }), results());
    expect(drifted).toEqual([]);
    expect(table).toContain("| tuning | passRate | 0.6761 | 0.6831 | 0.0070 |");
    expect(table).toContain("| tuning | agreement | 0.5733 | 0.5733 | 0.0000 |");
  });

  /** {@link openspec/specs/analysis-eval/spec.md#scenario-a-ratcheted-metric-moved} */
  it.each([
    ["up", 0.5813],
    ["down", 0.5653],
  ])("names a ratcheted metric that moved %s, with both values", (_, agreement) => {
    const { drifted } = evalDrift(results({ agreement }), results());
    expect(drifted).toEqual([{ metric: "agreement", fresh: agreement, committed: 0.5733 }]);
  });

  /** {@link openspec/specs/analysis-eval/spec.md#scenario-only-the-holdout-moved} */
  it("shows a holdout difference without counting it as drift", () => {
    const { table, drifted } = evalDrift(results({}, { agreement: 0.6 }), results());
    expect(drifted).toEqual([]);
    expect(table).toContain("| holdout | agreement | 0.55 | 0.6 | 0.0500 |");
  });

  /** {@link openspec/specs/analysis-eval/spec.md#requirement-the-weekly-run-fails-when-it-disagrees-with-the-committed-result} */
  it.each([undefined, null])(
    "counts a ratcheted metric that is %s on one side as drift",
    (gone) => {
      const without = results({ catchRate: gone });
      expect(evalDrift(without, results()).drifted).toEqual([
        { metric: "catchRate", fresh: null, committed: 0.9167 },
      ]);
      const { table, drifted } = evalDrift(results(), without);
      expect(drifted).toEqual([{ metric: "catchRate", fresh: 0.9167, committed: null }]);
      expect(table).toContain("| tuning | catchRate | - | 0.9167 | - |");
    },
  );

  it("does not crash on a metric or a set missing from both sides", () => {
    const empty = { ...results({ catchRate: null }), holdout: undefined };
    const { table, drifted } = evalDrift(empty, {
      ...empty,
      metrics: { ...TUNING, catchRate: undefined },
    });
    expect(drifted).toEqual([]);
    expect(table).toContain("| tuning | catchRate | - | - | - |");
    expect(table).toContain("| holdout | agreement | - | - | - |");
  });
});

describe("node scripts/eval-drift.ts", () => {
  /** Runs the script as the weekly job does. */
  function run(fresh: object) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "eval-drift-"));
    onTestFinished(() => fs.rmSync(dir, { recursive: true }));
    const files = [fresh, results()].map((r, i) => {
      const file = path.join(dir, `${i}.json`);
      fs.writeFileSync(file, JSON.stringify(r));
      return file;
    });
    const script = path.join(import.meta.dirname, "../eval-drift.ts");
    return spawnSync(process.execPath, [script, ...files], { encoding: "utf8" });
  }

  /** {@link openspec/specs/analysis-eval/spec.md#scenario-a-ratcheted-metric-moved} */
  it("prints the table, names the metric with both values and exits 1", () => {
    const { status, stdout, stderr } = run(results({ agreement: 0.5813 }));
    expect(stdout).toContain("| tuning | agreement | 0.5733 | 0.5813 | 0.0080 |");
    expect(stderr).toContain("::error::agreement drifted: 0.5813 in this run, 0.5733 in the");
    expect(status).toBe(1);
  });

  /** {@link openspec/specs/analysis-eval/spec.md#scenario-only-the-holdout-moved} */
  it("exits 0 when only the holdout moved", () => {
    expect(run(results({}, { agreement: 0.6 })).status).toBe(0);
  });
});
