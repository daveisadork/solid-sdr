import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { visualizer } from "rollup-plugin-visualizer";
import Icons from "unplugin-icons/vite";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const coiHeaders = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
  "Cross-Origin-Resource-Policy": "same-origin",
};

function getVersion(): string {
  if (process.env.APP_VERSION) {
    return process.env.APP_VERSION;
  }
  try {
    return execSync("git describe --tags", { encoding: "utf8" })
      .trim()
      .replace("-", "+");
  } catch {
    const pkg = JSON.parse(readFileSync("./package.json", "utf8")) as {
      version: string;
    };
    return `v${pkg.version}`;
  }
}

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(getVersion()),
  },
  plugins: [
    solid(),
    tailwindcss(),
    Icons({ compiler: "solid" }),
    visualizer(),
    VitePWA({
      registerType: "prompt",
      injectRegister: false,
      devOptions: {
        enabled: false,
        // generateSW globs dist, which does not exist in `vite`. Give workbox a dummy file.
        suppressWarnings: true,
      },
      manifest: {
        name: "SolidSDR",
        short_name: "SolidSDR",
        description: "Web client for FlexRadio SmartSDR radios.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#011d2d",
        theme_color: "#000000",
      },
      pwaAssets: {
        config: true,
      },
      workbox: {
        // Do not precache index.html. The page load must reach the network,
        // so an auth proxy in front of the server can show its login page.
        globPatterns: ["**/*.{js,css,wasm,svg,png,ico,tff,woff2}"],
        navigateFallback: "",
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: {
      "~": path.resolve(import.meta.dirname, "src"),
      "@repo/flexlib": path.resolve(
        import.meta.dirname,
        "../../packages/flexlib/src",
      ),
    },
  },
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
  server: {
    port: 3003,
    allowedHosts: true,
    proxy: {
      "/ws": {
        target: "ws://localhost:8080",
        ws: true,
        rewriteWsOrigin: true,
      },
      "/defaults.json": { target: "http://localhost:8080" },
    },
    headers: coiHeaders,
  },
  preview: {
    headers: coiHeaders,
  },
  build: {
    target: "esnext",
    rolldownOptions: {
      output: {
        // The radio client and these two libraries share the first paint.
        // Keep each of them in its own chunk so none of them crosses Vite's
        // 500 kB warning. `$initial` leaves settings-only modules in the
        // lazy chunks. Dependencies stay put so this split does not pull
        // those lazy modules onto the first load.
        codeSplitting: {
          groups: [
            {
              name: "kobalte",
              test: /node_modules[\\/]@kobalte[\\/]/,
              tags: ["$initial"],
              priority: 20,
              includeDependenciesRecursively: true,
            },
            {
              name: "flexlib",
              test: /packages[\\/]flexlib[\\/]/,
              tags: ["$initial"],
              priority: 20,
              includeDependenciesRecursively: false,
            },
          ],
        },
      },
    },
  },
});
