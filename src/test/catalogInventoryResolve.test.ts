import { describe, expect, it } from "vitest";
import { formatProductLinkLabel } from "@/lib/data/phase2/catalogInventoryResolve";

describe("formatProductLinkLabel", () => {
  const map = new Map([
    ["a1", { id: "a1", sku: "PEN-01", name: "Pen" }],
  ]);

  it("shows not linked when empty", () => {
    expect(formatProductLinkLabel([], null, map)).toBe("— not linked");
  });

  it("resolves consumables via map", () => {
    expect(
      formatProductLinkLabel([{ inventory_item_id: "a1", qty_per_unit: 2 }], null, map),
    ).toBe("PEN-01 × 2");
  });

  it("flags broken links", () => {
    expect(
      formatProductLinkLabel([{ inventory_item_id: "missing", qty_per_unit: 1 }], null, map),
    ).toContain("broken");
  });
});