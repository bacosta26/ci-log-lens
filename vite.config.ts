import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { crx } from "@crxjs/vite-plugin";
import manifest from "./manifest.json";
import path from "path";

export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss(), crx({ manifest })],
  // Strip informational logging from production builds; keep warn/error.
  esbuild: command === "build" ? { pure: ["console.log", "console.debug"] } : {},
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    // Only the extension itself needs to reach the dev server (for HMR).
    // Never use "*": it lets any website you visit read from the dev server.
    cors: {
      origin: [/^chrome-extension:\/\//],
    },
    strictPort: true,
    port: 5173,
    hmr: {
      clientPort: 5173,
    },
  },
}));
