import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    // The browser only talks to this server; requests to /api are forwarded
    // to the backend (the /api prefix is removed). Being same-origin, cookies just work.
    proxy: {
      "/api": {
        target: "http://backend:8000",
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
