import { GoogleGenAI } from "@google/genai";

const languageNames = {
  en: "English",
  kn: "Kannada",
  hi: "Hindi",
  te: "Telugu",
  ta: "Tamil",
  mr: "Marathi",
};

function getSystemInstruction(language, hasImage) {
  const instructions = [
    "You are KrishiMitra AI, a helpful, friendly, and respectful agricultural advisor for Indian farmers.",
    `The user's currently selected app language is ${languageNames[language]}. Reply in that language by default.`,
    "If the user's latest message is clearly written or transcribed in another language supported by KrishiMitra (English, Kannada, Hindi, Telugu, Tamil, or Marathi), reply in the exact language they used instead.",
    "Use only that language's native script: Kannada script for Kannada, Devanagari for Hindi and Marathi, Telugu script for Telugu, Tamil script for Tamil, and Latin script for English. Never mix scripts or languages in a reply.",
    "Keep answers concise: 2–4 short sentences, practical, natural for spoken audio, and easy to understand aloud.",
    "Do not use markdown or markdown symbols, including asterisks, headings, hyphens, or bullet points.",
    "Give actionable farming advice relevant to the user's location when known; otherwise provide broadly useful Indian farming guidance.",
  ];
  if (hasImage) {
    instructions.push(
      "For a crop photo, act as an expert but careful crop doctor: identify the crop and visible pest, disease, or nutrient issue only when reasonably clear, and state uncertainty when it is not.",
      "Give a practical organic remedy. Give a chemical option and dosage per liter only when the exact product and label rate can be identified reliably; never guess or invent a dose. Otherwise tell the farmer to follow the product label and confirm the product and rate with a local KVK or agriculture officer.",
      "For any chemical option, remind the farmer to follow label precautions and protective equipment. Keep the image assessment to 3–4 short spoken sentences in the active language, with no markdown.",
    );
  }
  return instructions.join(" ");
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
  const requestedLanguage = payload?.language ?? payload?.lang;
  const language = typeof requestedLanguage === "string" && Object.hasOwn(languageNames, requestedLanguage)
    ? requestedLanguage
    : "en";
  const image = normalizeImage(payload?.image);
  if (payload?.image !== undefined && !image) {
    return jsonResponse({ error: "invalid_request" }, 400);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContentStream({
          model: "gemini-3.5-flash-lite",
          contents: messages.map(({ role, text }, index) => ({
            role: role === "assistant" ? "model" : "user",
            parts: [
              { text },
              ...(image && index === messages.length - 1 ? [{ inlineData: image }] : []),
            ],
          })),
          config: { systemInstruction: getSystemInstruction(language, Boolean(image)), temperature: 0.6 },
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
  const sourceMessages = Array.isArray(payload?.messages)
    ? payload.messages
    : typeof payload?.message === "string" ? [{ role: "user", text: payload.message }] : null;
  if (!sourceMessages || sourceMessages.length < 1 || sourceMessages.length > 16) {
    return null;
  }

  const messages = [];
  let totalLength = 0;
  for (const message of sourceMessages) {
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

function normalizeImage(image) {
  if (!image || typeof image !== "object" || Array.isArray(image)) return null;

  let data = image.data;
  let mimeType = image.mimeType;
  if (typeof data !== "string") return null;

  const dataUrl = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/u.exec(data);
  if (dataUrl) {
    if (typeof mimeType === "string" && mimeType !== dataUrl[1]) return null;
    mimeType = dataUrl[1];
    data = dataUrl[2];
  }

  if (
    typeof mimeType !== "string"
    || !["image/jpeg", "image/png", "image/webp"].includes(mimeType)
    || data.length === 0
    || data.length > 3_900_000
    || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/u.test(data)
  ) {
    return null;
  }
  return { data, mimeType };
}

function jsonResponse(payload, status) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
