// Runs the renderer alone in a browser (mock data), for design reviews and screen tests.
import { resolve } from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: resolve(__dirname, "src/renderer"),
  base: "./",
  resolve: { alias: { "@renderer": resolve(__dirname, "src/renderer"), "@shared": resolve(__dirname, "src/shared") } },
  plugins: [react()],
  build: { outDir: resolve(__dirname, "out/web"), emptyOutDir: true },
  server: { port: 5180 }
});
