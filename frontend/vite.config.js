import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development the Vite server (port 5173) forwards API calls to Express (port 5000).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:5000",
      "/health": "http://localhost:5000",
    },
  },
});
