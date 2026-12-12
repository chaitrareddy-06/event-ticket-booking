import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // A fixed port, so the backend always knows which address to allow.
  server: { port: 5173, strictPort: true },
});
