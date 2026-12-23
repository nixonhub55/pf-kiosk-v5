import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";

const folders = [
  "app",
  "assets",
  "common",
  "features",
  "layouts",
  "pages",
  "routes",
  "shared",
];

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const VITE_API_PROXY_TARGET =
    env.VITE_API_PROXY_TARGET || "http://pfnew.payfactor.ft:8083";
  const apiOrigin = VITE_API_PROXY_TARGET.replace(/\/$/, "");
  const faceRecognitionEnabled = env.ENABLE_FR?.trim().toLowerCase() === "true";

  return {
    base: "/pf-kiosk-v5/",
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        "/pf-kiosk-v5/api": { target: apiOrigin, changeOrigin: true },
        "/api": {
          target: apiOrigin,
          changeOrigin: true,
          rewrite: (path) => `/pf-kiosk-v5${path}`,
        },
        "/admin": { target: apiOrigin, changeOrigin: true },
        "/models": { target: apiOrigin, changeOrigin: true },
      },
    },
    resolve: {
      alias: Object.fromEntries(
        folders.map((folder) => [
          `@${folder}`,
          fileURLToPath(new URL(`./react/${folder}`, import.meta.url)),
        ]),
      ),
    },
    define: {
      __ENABLE_FR__: JSON.stringify(faceRecognitionEnabled),
      __APP_VERSION__: JSON.stringify("4.0.0"),
      __COMMIT_HASH__: JSON.stringify("native"),
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    },
  };
});
