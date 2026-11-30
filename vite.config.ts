import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

function siteOrigin(): string {
  return (process.env.VITE_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "inject-og-image-url",
      transformIndexHtml(html) {
        const origin = siteOrigin();
        const ogImage = origin ? `${origin}/og-image.jpg` : "/og-image.jpg";
        return html.replaceAll("__OG_IMAGE_URL__", ogImage);
      },
    },
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});