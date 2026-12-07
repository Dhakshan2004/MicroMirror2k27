// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import netlify from "@netlify/vite-plugin-tanstack-start";

const isNetlifyBuild = process.env['NETLIFY'] === 'true';
const isRailwayBuild = process.env['RAILWAY_BUILD'] === 'true';

if (isNetlifyBuild && !process.env['VITE_API_BASE_URL']?.trim()) {
  throw new Error('Set VITE_API_BASE_URL to the deployed API origin in the Netlify build environment for this deploy context.');
}

if (isRailwayBuild && !process.env['VITE_API_BASE_URL']?.trim()) {
  throw new Error('Set VITE_API_BASE_URL to the deployed API origin before building for Railway.');
}

export default defineConfig({
  plugins: isNetlifyBuild ? [netlify()] : [],
  nitro: isNetlifyBuild ? false : isRailwayBuild ? { preset: 'node-server' } : undefined,
  vite: {
    server: {
      proxy: {
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true,
          secure: false,
        },
      },
    },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
