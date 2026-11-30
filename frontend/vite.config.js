import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const here = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: here,
  plugins: [
    react(),
    {
      name: "clean-hashed-assets",
      buildStart() {
        fs.rmSync(path.resolve(here, "..", "public", "assets"), {
          recursive: true,
          force: true,
        });
      },
    },
  ],
  base: "/",
  build: {
    outDir: path.resolve(here, "..", "public"),
    emptyOutDir: false,
    sourcemap: false,
    rollupOptions: {
      input: {
        index: path.resolve(here, "index.html"),
        howItWorks: path.resolve(here, "how-it-works.html"),
        pricing: path.resolve(here, "pricing.html"),
        auth: path.resolve(here, "auth.html"),
        app: path.resolve(here, "app.html"),
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:4317",
        changeOrigin: false,
      },
    },
  },
});
