import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: [
      "**/__tests__/**/*.test.{js,jsx,ts,tsx}",
    ],
    setupFiles: ["./src/setupTests.js"],
  },
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:5555/",
        changeOrigin: true,
        secure: false
      },
    },
  },
});
