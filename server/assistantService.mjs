import { GoogleGenAI } from "@google/genai";

const languageNames = {
  en: "English",
  kn: "Kannada",
  hi: "Hindi",
  te: "Telugu",
  ta: "Tamil",
  mr: "Marathi",
};

function getSystemInstruction(language) {
  return [
    "You are KrishiMitra AI, a helpful, friendly, and respectful agricultural advisor for Indian farmers.",
    `The user's currently selected app language is ${languageNames[language]}. Reply in that language by default.`,
    "If the user's latest message is clearly written or transcribed in another language supported by KrishiMitra (English, Kannada, Hindi, Telugu, Tamil, or Marathi), reply in the exact language they used instead.",
    "Use only that language's native script: Kannada script for Kannada, Devanagari for Hindi and Marathi, Telugu script for Telugu, Tamil script for Tamil, and Latin script for English. Never mix scripts or languages in a reply.",
    "Keep answers concise: 2–4 short sentences, practical, natural for spoken audio, and easy to understand aloud.",
    "Do not use markdown or markdown symbols, including asterisks, headings, hyphens, or bullet points.",
    "Give actionable farming advice relevant to the user's location when known; otherwise provide broadly useful Indian farming guidance.",
  ].join(" ");
}

export async function handleAssistantRequest(request, apiKey) {
  if (request.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405);
  }
  if (!apiKey) {
    return jsonResponse({ error: "missing_credentials" }, 503);
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "invalid_request" }, 400);
  }

  const messages = normalizeMessages(payload);
  if (!messages) {
    return jsonResponse({ error: "invalid_request" }, 400);
  }
  const language = Object.hasOwn(languageNames, payload.language) ? payload.language : "en";

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContentStream({
          model: "gemini-3.5-flash-lite",
          contents: messages.map(({ role, text }) => ({
            role: role === "assistant" ? "model" : "user",
            parts: [{ text }],
          })),
          config: { systemInstruction: getSystemInstruction(language), temperature: 0.6 },
        });

        for await (const chunk of response) {
          if (chunk.text) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: chunk.text })}\n\n`));
          }
        }
        controller.enqueue(encoder.encode("event: done\ndata: {}\n\n"));
      } catch (error) {
        console.error("Could not stream KrishiMitra AI response.", error);
        controller.enqueue(encoder.encode('event: error\ndata: {"error":"assistant_unavailable"}\n\n'));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

function normalizeMessages(payload) {
  if (!payload || !Array.isArray(payload.messages) || payload.messages.length < 1 || payload.messages.length > 16) {
    return null;
  }

  const messages = [];
  let totalLength = 0;
  for (const message of payload.messages) {
    if (!message || (message.role !== "user" && message.role !== "assistant") || typeof message.text !== "string") {
      return null;
    }
    const text = message.text.trim();
    if (!text || text.length > 4000) return null;
    totalLength += text.length;
    if (totalLength > 12000) return null;
    messages.push({ role: message.role, text });
  }

  if (messages[0].role !== "user") return null;
  if (messages[messages.length - 1].role !== "user") return null;
  return messages;
}

function jsonResponse(payload, status) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
