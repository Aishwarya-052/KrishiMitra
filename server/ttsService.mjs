const languageCodes = {
  en: "en",
  kn: "kn",
  hi: "hi",
  te: "te",
  ta: "ta",
  mr: "mr",
};
const MAX_CHUNK_LENGTH = 180;
const MAX_TEXT_LENGTH = 20000;
const browserUserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export async function handleTtsRequest(request, fetchImpl = fetch) {
  if (request.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405);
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
    || typeof payload.lang !== "string"
  ) {
    return jsonResponse({ error: "invalid_request" }, 400);
  }
  if (payload.text.trim().length > MAX_TEXT_LENGTH) {
    return jsonResponse({ error: "text_too_long" }, 413);
  }

  const lang = payload.lang.trim().toLowerCase().split("-")[0];
  if (!Object.hasOwn(languageCodes, lang)) {
    return jsonResponse({ error: "unsupported_language" }, 400);
  }

  const chunks = splitTextIntoChunks(payload.text.trim());
  if (!chunks.length) {
    return jsonResponse({ error: "invalid_request" }, 400);
  }
  const audioBuffers = [];
  for (const chunk of chunks) {
    const url = new URL("https://translate.googleapis.com/translate_tts");
    url.searchParams.set("ie", "UTF-8");
    url.searchParams.set("client", "gtx");
    url.searchParams.set("tl", languageCodes[lang]);
    url.searchParams.set("q", chunk);

    let upstream;
    try {
      upstream = await fetchImpl(url, {
        headers: {
          "User-Agent": browserUserAgent,
          Accept: "*/*",
        },
      });
    } catch (error) {
      console.error("Could not reach the Google Translate speech service.", error);
      return jsonResponse({ error: "tts_unavailable" }, 502);
    }
    if (!upstream.ok) {
      console.error("Google Translate speech returned an unsuccessful response.", upstream.status);
      return jsonResponse({ error: "tts_unavailable" }, 502);
    }

    let audioBuffer;
    try {
      audioBuffer = Buffer.from(await upstream.arrayBuffer());
    } catch {
      return jsonResponse({ error: "tts_invalid_response" }, 502);
    }
    if (!audioBuffer.length) {
      return jsonResponse({ error: "tts_invalid_response" }, 502);
    }
    audioBuffers.push(audioBuffer);
  }

  return new Response(Buffer.concat(audioBuffers), {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function splitTextIntoChunks(text, maxLength = MAX_CHUNK_LENGTH) {
  const sentences = text.match(/[^.!?।॥]+[.!?।॥]*/gu) ?? [];
  const chunks = [];
  let current = "";

  function pushChunk(chunk) {
    const normalized = chunk.trim();
    if (normalized) chunks.push(normalized);
  }

  for (const sentence of sentences) {
    const normalized = sentence.trim();
    if (!normalized) continue;

    if (normalized.length > maxLength) {
      pushChunk(current);
      current = "";
      for (const fragment of splitLongSentence(normalized, maxLength)) {
        pushChunk(fragment);
      }
      continue;
    }

    const combined = current ? `${current} ${normalized}` : normalized;
    if (combined.length <= maxLength) {
      current = combined;
    } else {
      pushChunk(current);
      current = normalized;
    }
  }

  pushChunk(current);
  return chunks;
}

function splitLongSentence(sentence, maxLength) {
  const fragments = [];
  let current = "";

  for (const word of sentence.split(/\s+/u)) {
    if (word.length > maxLength) {
      if (current) fragments.push(current);
      current = "";
      let fragment = "";
      for (const character of Array.from(word)) {
        if (fragment.length + character.length > maxLength) {
          fragments.push(fragment);
          fragment = "";
        }
        fragment += character;
      }
      if (fragment) fragments.push(fragment);
      continue;
    }

    const combined = current ? `${current} ${word}` : word;
    if (combined.length <= maxLength) {
      current = combined;
    } else {
      if (current) fragments.push(current);
      current = word;
    }
  }

  if (current) fragments.push(current);
  return fragments;
}

function jsonResponse(payload, status) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
