import { describe, expect, it } from "vitest";
import { PHASE_1_POLISH } from "@/progress/manifest";

describe("Phase 1 completion", () => {
  it("marks all polish checklist items done", () => {
    const pending = PHASE_1_POLISH.filter((item) => !item.done);
    expect(pending, `Pending: ${pending.map((p) => p.id).join(", ")}`).toEqual([]);
  });
});