import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const uiDir = import.meta.dirname;

export default defineConfig({
  plugins: [react()],
  cacheDir: "/Volumes/Extreme SSD/261201-development/wt/software-engineer/awai-5008-vite-cache",
  resolve: {
    alias: {
      "@kami-daw/osdk-sdk": resolve(uiDir, "../osdk/sdk/index.ts"),
      "@kami-daw/osdk-metadata": resolve(uiDir, "../osdk/ontology-metadata.json"),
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
