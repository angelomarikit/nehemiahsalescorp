import { describe, expect, it } from "vitest";
import { branchNameFromCode, displayBranchName } from "@/lib/data/branches";

describe("branch display names", () => {
  it("normalizes legacy title case campus names", () => {
    expect(displayBranchName("NVSU Bayombong")).toBe("NVSU BAYOMBONG");
    expect(displayBranchName("NVSU Bambang")).toBe("NVSU BAMBANG");
    expect(displayBranchName("NVSU BAYOMBONG")).toBe("NVSU BAYOMBONG");
  });

  it("maps stable branch codes", () => {
    expect(branchNameFromCode("NVSU-BAYOMBONG")).toBe("NVSU BAYOMBONG");
    expect(branchNameFromCode("NVSU-BAMBANG")).toBe("NVSU BAMBANG");
  });
});