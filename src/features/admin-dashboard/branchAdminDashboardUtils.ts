import { displayBranchName } from "@/lib/data/branches";

export function displayNameFromEmail(email: string | null | undefined): string {
  if (!email) return "Admin";
  const local = email.split("@")[0] ?? "Admin";
  return local.replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function branchNameFromLabel(activeBranchLabel: string | null): string {
  if (!activeBranchLabel) return "your branch";
  const segment = activeBranchLabel.split("·").pop()?.trim();
  return displayBranchName(segment || activeBranchLabel);
}