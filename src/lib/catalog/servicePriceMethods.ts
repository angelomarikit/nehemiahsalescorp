/** Common POS labels for `services.price_method` (free text is also allowed in DB). */
export const SERVICE_PRICE_METHOD_PRESETS = [
  "flat",
  "per piece",
  "per job",
  "per page",
  "per set",
  "per sheet",
  "per sqft",
] as const;

export function priceMethodSelectValue(method: string, presets: readonly string[]) {
  return presets.includes(method) ? method : "__custom__";
}