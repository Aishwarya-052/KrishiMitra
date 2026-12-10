const languageLocales = {
  en: "en-IN",
  kn: "kn-IN",
  hi: "hi-IN",
  te: "te-IN",
  ta: "ta-IN",
  mr: "mr-IN",
};

export async function handleTtsRequest(request, apiKey, fetchImpl = fetch) {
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
  if (
    !payload
    || typeof payload.text !== "string"
    || !payload.text.trim()
    || payload.text.trim().length > 5000
    || typeof payload.lang !== "string"
    || !Object.hasOwn(languageLocales, payload.lang)
  ) {
    return jsonResponse({ error: "invalid_request" }, 400);
  }

  let upstream;
  try {
    upstream = await fetchImpl(
      `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: { text: payload.text.trim() },
          voice: { languageCode: languageLocales[payload.lang] },
          audioConfig: { audioEncoding: "MP3" },
        }),
      },
    );
  } catch (error) {
    console.error("Could not reach the text-to-speech service.", error);
    return jsonResponse({ error: "tts_unavailable" }, 502);
  }
  if (!upstream.ok) {
    console.error("The text-to-speech service returned an unsuccessful response.", upstream.status);
    return jsonResponse({ error: "tts_unavailable" }, 502);
  }

  let audioContent;
  try {
    audioContent = (await upstream.json()).audioContent;
  } catch {
    return jsonResponse({ error: "tts_invalid_response" }, 502);
  }
  if (typeof audioContent !== "string" || !audioContent) {
    return jsonResponse({ error: "tts_invalid_response" }, 502);
  }

  return new Response(Buffer.from(audioContent, "base64"), {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function jsonResponse(payload, status) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
