import { handleAssistantRequest } from "../server/assistantService.mjs";

export default async function handler(req, res) {
  const requestUrl = new URL(req.url ?? "/api/assistant", "http://localhost");
  let payload = req.body;
  if (typeof payload === "string") {
    try {
      payload = JSON.parse(payload);
    } catch {
      payload = undefined;
    }
  }

  const request = new Request(requestUrl, {
    method: req.method ?? "GET",
    headers: { "Content-Type": "application/json" },
    body: req.method === "POST" && payload !== undefined ? JSON.stringify(payload) : undefined,
  });
  const apiResponse = await handleAssistantRequest(request, process.env.GEMINI_API_KEY);
  res.writeHead(apiResponse.status, Object.fromEntries(apiResponse.headers));
  if (!apiResponse.body) {
    res.end();
    return;
  }
  for await (const chunk of apiResponse.body) res.write(chunk);
  res.end();
}
