import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadEnv, defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { getMandiApiKey, handleMandiRequest } from "./server/mandiService.mjs";
import { handleAssistantRequest } from "./server/assistantService.mjs";
import { handleTtsRequest } from "./server/ttsService.mjs";

const pwaStaticFiles = [
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
];

function pwaPlugin() {
  return {
    name: "krishimitra-pwa",
    apply: "build" as const,
    generateBundle(_options: unknown, bundle: Record<string, { type: string; code?: string; source?: string | Uint8Array }>) {
      const bundledAssets = Object.keys(bundle)
        .filter((fileName) => /\.(?:css|html|js|svg|png|webp|woff2?|ttf)$/iu.test(fileName))
        .sort();
      const precacheUrls = [...new Set([
        "/index.html",
        ...pwaStaticFiles.map((fileName) => `/${fileName}`),
        ...bundledAssets.map((fileName) => `/${fileName}`),
      ])];
      const revision = createHash("sha256");
      for (const fileName of bundledAssets) {
        const output = bundle[fileName];
        revision.update(fileName);
        revision.update(output.type === "chunk" ? output.code ?? "" : output.source ?? "");
      }
      for (const fileName of pwaStaticFiles) {
        revision.update(fileName);
        revision.update(readFileSync(resolve(process.cwd(), "public", fileName)));
      }
      const cacheName = `krishimitra-static-${revision.digest("hex").slice(0, 12)}`;
      const source = `
const CACHE_NAME = ${JSON.stringify(cacheName)};
const PRECACHE_URLS = ${JSON.stringify(precacheUrls)};
self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(PRECACHE_URLS);
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames
      .filter((name) => name.startsWith("krishimitra-static-") && name !== CACHE_NAME)
      .map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (request.mode === "navigate") {
    event.respondWith(caches.match("/index.html").then((cached) => cached || fetch(request)));
    return;
  }
  if (!/\\.(?:css|html|js|svg|png|webp|woff2?|ttf|webmanifest)$/iu.test(url.pathname)) return;
  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
`;
      this.emitFile({ type: "asset", fileName: "sw.js", source });
    },
  };
}

function apiPlugin(apiKey: string | undefined, geminiApiKey: string | undefined) {
  async function handle(request: import("node:http").IncomingMessage, response: import("node:http").ServerResponse, next: () => void) {
    if (!request.url) {
      next();
      return;
    }

    try {
      const requestUrl = new URL(request.url, "http://localhost");
      if (requestUrl.pathname === "/api/assistant") {
        let body: string | undefined;
        if (request.method === "POST") {
          const chunks: Buffer[] = [];
          for await (const chunk of request) chunks.push(Buffer.from(chunk));
          body = Buffer.concat(chunks).toString("utf8");
        }
        const apiResponse = await handleAssistantRequest(new Request(requestUrl, {
          method: request.method,
          headers: { "Content-Type": request.headers["content-type"] ?? "application/json" },
          body,
        }), geminiApiKey);
        response.writeHead(apiResponse.status, Object.fromEntries(apiResponse.headers));
        if (!apiResponse.body) {
          response.end();
          return;
        }
        for await (const chunk of apiResponse.body) response.write(chunk);
        response.end();
        return;
      }
      if (requestUrl.pathname === "/api/tts") {
        let body: string | undefined;
        if (request.method === "POST") {
          const chunks: Buffer[] = [];
          for await (const chunk of request) chunks.push(Buffer.from(chunk));
          body = Buffer.concat(chunks).toString("utf8");
        }
        const apiResponse = await handleTtsRequest(new Request(requestUrl, {
          method: request.method,
          headers: { "Content-Type": request.headers["content-type"] ?? "application/json" },
          body,
        }));
        response.writeHead(apiResponse.status, Object.fromEntries(apiResponse.headers));
        response.end(Buffer.from(await apiResponse.arrayBuffer()));
        return;
      }
      if (requestUrl.pathname !== "/api/mandi") {
        next();
        return;
      }
      const apiResponse = await handleMandiRequest(new Request(requestUrl, { method: request.method }), apiKey);
      response.writeHead(apiResponse.status, Object.fromEntries(apiResponse.headers));
      response.end(await apiResponse.text());
    } catch (error) {
      console.error("Could not handle KrishiMitra API request.", error);
      response.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
      response.end(JSON.stringify(requestUrl.pathname === "/api/mandi"
        ? { error: "internal_server_error", fallbackReason: "Mandi API unavailable" }
        : { error: "internal_server_error" }));
    }
  }

  return {
    name: "krishimitra-api",
    configureServer(server: import("vite").ViteDevServer) {
      server.middlewares.use((request, response, next) => void handle(request, response, next));
    },
    configurePreviewServer(server: import("vite").PreviewServer) {
      server.middlewares.use((request, response, next) => void handle(request, response, next));
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const apiKey = getMandiApiKey({
    DATA_GOV_API_KEY: process.env.DATA_GOV_API_KEY || env.DATA_GOV_API_KEY,
    VITE_DATA_GOV_API_KEY: process.env.VITE_DATA_GOV_API_KEY || env.VITE_DATA_GOV_API_KEY,
    DATA_GOV_IN_API_KEY: process.env.DATA_GOV_IN_API_KEY || env.DATA_GOV_IN_API_KEY,
  });
  const geminiApiKey = process.env.GEMINI_API_KEY || env.GEMINI_API_KEY;
  return {
    plugins: [react(), pwaPlugin(), apiPlugin(apiKey, geminiApiKey)],
  };
});
