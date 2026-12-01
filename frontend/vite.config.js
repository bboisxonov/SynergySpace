import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    // Any request to /api goes to Django, so the browser sees one origin
    // and we don't need CORS settings.
    proxy: {
      "/api": "http://127.0.0.1:8000",
    },
  },
});
