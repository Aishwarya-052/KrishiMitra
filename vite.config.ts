import { loadEnv, defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { handleMandiRequest } from "./server/mandiService.mjs";
import { handleAssistantRequest } from "./server/assistantService.mjs";
import { handleTtsRequest } from "./server/ttsService.mjs";

function apiPlugin(apiKey: string | undefined, geminiApiKey: string | undefined, googleTtsApiKey: string | undefined) {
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
        }), googleTtsApiKey);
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
      response.end(JSON.stringify({ error: "internal_server_error" }));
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
  const apiKey = process.env.DATA_GOV_IN_API_KEY || env.DATA_GOV_IN_API_KEY;
  const geminiApiKey = process.env.GEMINI_API_KEY || env.GEMINI_API_KEY;
  const googleTtsApiKey = process.env.GOOGLE_TTS_API_KEY || env.GOOGLE_TTS_API_KEY;
  return {
    plugins: [react(), apiPlugin(apiKey, geminiApiKey, googleTtsApiKey)],
  };
});
