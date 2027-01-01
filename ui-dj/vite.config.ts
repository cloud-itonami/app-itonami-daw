import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const uiDir = import.meta.dirname;

export default defineConfig({
  base: "./",
  plugins: [react()],
  ...(process.env.VITE_CACHE_DIR ? { cacheDir: process.env.VITE_CACHE_DIR } : {}),
  resolve: {
    alias: {
      "@kami-daw/osdk-sdk": resolve(uiDir, "../osdk/sdk/index.ts"),
      "@kami-daw/osdk-metadata": resolve(uiDir, "../osdk/ontology-metadata.json"),
      "@kami-daw/osdk-presets": resolve(uiDir, "../osdk/style-presets.mts"),
      "@osdk/foundry.admin": resolve(uiDir, "src/osdk/optionalAdminStub.ts"),
    },
  },
  server: {
    host: "127.0.0.1",
    port: 9631,
    fs: {
      allow: [uiDir, resolve(uiDir, "..")],
    },
  },
  build: {
    outDir: resolve(uiDir, "dist"),
    emptyOutDir: true,
    target: "es2022",
    sourcemap: false,
  },
});
