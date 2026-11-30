import { describe, expect, it } from "vitest";
import { buildProgressReport } from "@/progress/buildReport";
import { PROGRESS_WEIGHTS } from "@/progress/manifest";

describe("progress report", () => {
  it("emits console report for npm run progress", () => {
    const snapshot = buildProgressReport();
    // eslint-disable-next-line no-console
    console.log("\n" + snapshot.reportText);
    expect(snapshot.overallPct).toBeGreaterThanOrEqual(0);
    expect(snapshot.overallPct).toBeLessThanOrEqual(100);
    const weightSum = Object.values(PROGRESS_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(weightSum).toBeCloseTo(1, 5);
  });
});