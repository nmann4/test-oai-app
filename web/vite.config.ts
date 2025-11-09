import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  define: {
    // Fix "process is not defined" error
    "process.env": {},
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  build: {
    outDir: "dist",
    lib: {
      entry: "src/index.tsx",
      formats: ["es"],
      fileName: "component",
    },
    rollupOptions: {
      external: [],
      output: {
        assetFileNames: "component.[ext]",
        // Don't include base64 fonts inline
        inlineDynamicImports: true,
      },
    },
    // Ensure proper minification
    minify: "terser",
    terserOptions: {
      compress: {
        drop_console: false,
      },
    },
  },
});
