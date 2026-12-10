import { handleTtsRequest } from "../server/ttsService.mjs";

export default async function handler(req, res) {
  let payload = req.body;
  if (typeof payload === "string") {
    try {
      payload = JSON.parse(payload);
    } catch {
      payload = undefined;
    }
  }

  const request = new Request(new URL(req.url ?? "/api/tts", "http://localhost"), {
    method: req.method ?? "GET",
    headers: { "Content-Type": "application/json" },
    body: req.method === "POST" && payload !== undefined ? JSON.stringify(payload) : undefined,
  });
  const apiResponse = await handleTtsRequest(request, process.env.GOOGLE_TTS_API_KEY);
  res.writeHead(apiResponse.status, Object.fromEntries(apiResponse.headers));
  res.end(Buffer.from(await apiResponse.arrayBuffer()));
}
