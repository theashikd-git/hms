import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  server: {
    port: 5173,
    // Leading-dot entries allow any subdomain, so this keeps working across
    // ngrok restarts (the random subdomain changes each session unless
    // you're on a reserved domain).
    allowedHosts: [".ngrok-free.dev", ".ngrok-free.app", ".ngrok.io", ".ngrok.app"],
    proxy: {
      "/api": { target: "http://localhost:8081", changeOrigin: true },
    },
  },
});
