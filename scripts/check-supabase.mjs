import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnvLocal() {
  const path = resolve(process.cwd(), ".env.local");
  let text;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    console.error("Missing .env.local — copy from .env.example and add VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY.");
    process.exit(1);
  }
  const vars = {};
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    vars[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim();
  }
  return vars;
}

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: anonKey } = loadEnvLocal();

if (!url || !anonKey) {
  console.error("Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local");
  process.exit(1);
}

let host;
try {
  host = new URL(url).host;
} catch {
  console.error("VITE_SUPABASE_URL is not a valid URL");
  process.exit(1);
}

const res = await fetch(`${url.replace(/\/$/, "")}/auth/v1/health`, {
  headers: {
    apikey: anonKey,
    Authorization: `Bearer ${anonKey}`,
  },
});

if (!res.ok) {
  console.error(`Supabase unreachable (${res.status} ${res.statusText}) at ${host}`);
  process.exit(1);
}

console.log(`Supabase OK — connected to ${host}`);
console.log("App: npm run dev  →  sign in as owner  →  /owner/branches and /owner/users");