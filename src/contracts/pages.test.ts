import { describe, expect, it } from "vitest";
import { PAGE_CONTRACTS, contractForPageId } from "@/contracts/pages";

describe("PAGE_CONTRACTS", () => {
  it("defines exactly 31 Phase 1 pages (1.01–1.31)", () => {
    expect(PAGE_CONTRACTS).toHaveLength(31);
    const ids = PAGE_CONTRACTS.map((p) => p.id);
    expect(new Set(ids).size).toBe(31);
    for (let n = 1; n <= 31; n++) {
      const id = `1.${String(n).padStart(2, "0")}`;
      expect(ids).toContain(id);
    }
  });

  it("has unique routes", () => {
    const routes = PAGE_CONTRACTS.map((p) => p.route);
    expect(new Set(routes).size).toBe(routes.length);
  });

  it("marks all 31 pages live (Phase 2)", () => {
    expect(PAGE_CONTRACTS.every((p) => p.stage === "live")).toBe(true);
  });

  it("resolves contractForPageId", () => {
    expect(contractForPageId("1.17")?.route).toBe("/pos");
    expect(contractForPageId("9.99")).toBeUndefined();
  });
});