import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react()],
    server: {
      headers: { "Cross-Origin-Opener-Policy": "same-origin-allow-popups" },
      port: 5173,
      strictPort: true,
      proxy: { "/api": env.API_PROXY_TARGET || "http://127.0.0.1:3001" },
    },
    preview: {
      port: 4173,
      strictPort: true,
      headers: { "Cross-Origin-Opener-Policy": "same-origin-allow-popups" },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("/src/locales/")) return "language";
          },
        },
      },
    },
  };
});
