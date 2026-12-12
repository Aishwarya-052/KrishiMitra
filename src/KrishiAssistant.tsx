import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { createSpeechPlayer } from "./speech";

type Language = "en" | "kn" | "hi" | "te" | "ta" | "mr";
type FollowUpTopic = "weather" | "inputs" | "pests" | "market" | "general";
type Message = { id: number; role: "user" | "assistant"; text: string; followUpTopic?: FollowUpTopic };
type PreparedImage = { preview: string; data: string; mimeType: "image/jpeg" };
type CameraFacingMode = "environment" | "user";
type AssistantFabPosition = { x: number; y: number };
type AssistantFabDrag = {
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  moved: boolean;
  position: AssistantFabPosition;
};
const ASSISTANT_FAB_POSITION_KEY = "krishiMitraAssistantFabPosition";

function readAssistantFabPosition(): AssistantFabPosition | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = window.localStorage.getItem(ASSISTANT_FAB_POSITION_KEY);
    if (!saved) return null;
    const parsed: unknown = JSON.parse(saved);
    if (!parsed || typeof parsed !== "object") return null;
    const { x, y } = parsed as { x?: unknown; y?: unknown };
    return typeof x === "number" && Number.isFinite(x) && typeof y === "number" && Number.isFinite(y)
      ? { x, y }
      : null;
  } catch (error) {
    console.error("Could not load the KrishiMitra AI button position.", error);
    return null;
  }
}

function saveAssistantFabPosition(position: AssistantFabPosition) {
  try {
    window.localStorage.setItem(ASSISTANT_FAB_POSITION_KEY, JSON.stringify(position));
  } catch (error) {
    console.error("Could not save the KrishiMitra AI button position.", error);
  }
}

function clampAssistantFabPosition(
  position: AssistantFabPosition,
  width: number,
  height: number,
): AssistantFabPosition {
  const margin = 12;
  return {
    x: Math.round(Math.min(Math.max(margin, position.x), Math.max(margin, window.innerWidth - width - margin))),
    y: Math.round(Math.min(Math.max(margin, position.y), Math.max(margin, window.innerHeight - height - margin))),
  };
}

export type AssistantWeatherContext = {
  location: string;
  temperature: number | null;
  humidity: number | null;
  rainProbability: number | null;
  expectedRainMm: number | null;
  windSpeedKmh: number | null;
  source: "live" | "cached";
  updatedAt: string | null;
};
export type AssistantMarketRate = {
  state: string;
  district: string;
  market: string;
  variety: string | null;
  arrivalDate: string;
  minPrice: number | null;
  maxPrice: number | null;
  modalPrice: number;
};
export type AssistantMarketContext = {
  commodity: string;
  dataSource: "live" | "cached" | "sample" | "sample-cached";
  fetchedAt: string;
  rates: AssistantMarketRate[];
};
type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = Event & { results: ArrayLike<RecognitionResult> };
type RecognitionErrorEvent = Event & { error: string };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

const languageOptions: { code: Language; name: string; locale: string }[] = [
  { code: "en", name: "English", locale: "en-IN" },
  { code: "kn", name: "ಕನ್ನಡ", locale: "kn-IN" },
  { code: "hi", name: "हिन्दी", locale: "hi-IN" },
  { code: "te", name: "తెలుగు", locale: "te-IN" },
  { code: "ta", name: "தமிழ்", locale: "ta-IN" },
  { code: "mr", name: "मराठी", locale: "mr-IN" },
];
const localeForLanguage = (language: Language) =>
  languageOptions.find((option) => option.code === language)?.locale ?? "en-IN";

const MAX_COMPRESSED_IMAGE_DATA_URL_LENGTH = 3_800_000;

async function prepareImage(file: File): Promise<PreparedImage> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const loadedImage = new Image();
    loadedImage.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(loadedImage);
    };
    loadedImage.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("The selected image could not be decoded."));
    };
    loadedImage.src = objectUrl;
  });
  const sourceWidth = image.naturalWidth;
  const sourceHeight = image.naturalHeight;
  if (!sourceWidth || !sourceHeight) throw new Error("The selected image has invalid dimensions.");

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas image compression is unavailable.");

  let scale = Math.min(1, 1024 / Math.max(sourceWidth, sourceHeight));
  for (let attempt = 0; attempt < 8; attempt += 1) {
    canvas.width = Math.max(1, Math.round(sourceWidth * scale));
    canvas.height = Math.max(1, Math.round(sourceHeight * scale));
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const preview = canvas.toDataURL("image/jpeg", 0.75);
    if (!preview.startsWith("data:image/jpeg;base64,")) {
      throw new Error("The selected image could not be encoded as JPEG.");
    }
    if (preview.length <= MAX_COMPRESSED_IMAGE_DATA_URL_LENGTH) {
      return {
        preview,
        data: preview.slice("data:image/jpeg;base64,".length),
        mimeType: "image/jpeg",
      };
    }
    scale *= 0.8;
  }
  throw new Error("The selected image is too large after compression.");
}

function whatsappShareUrl(text: string) {
  const cleanText = text
    .replace(/\*\*/gu, "")
    .replace(/(^|\n)\s*#{1,6}\s*/gu, "$1")
    .replace(/(^|\n)\s*[-*]\s+/gu, "$1")
    .trim();
  return `https://wa.me/?text=${encodeURIComponent(`${cleanText}\n\n— ಕೃಷಿಮಿತ್ರ AI (KrishiMitra)`)}`;
}

const copy = {
  en: {
    title: "KrishiMitra AI", subtitle: "Ask a farming question", fab: "Ask KrishiMitra AI",
    welcome: "Hello! What would you like to know about your crops, weather, or farming?",
    placeholder: "Type your farming question…", listening: "Listening…", mic: "Start speaking",
    stopListening: "Stop listening", send: "Send", close: "Close assistant", typing: "Writing a reply…",
    speechUnavailable: "Speech recognition is unavailable. Please type your question.",
    speechError: "Audio could not be played. Check your audio settings and try again.",
    assistantError: "Could not get a reply right now. Please try again shortly.",
    missingKey: "The AI service is not configured. An administrator must set GEMINI_API_KEY.",
    microphoneError: "Allow microphone access and try again.", voiceOn: "🔊 Voice On", mute: "🔇 Mute",
    listen: "🔊 Listen", stop: "⏹ Stop", language: "AI language",
    quickAskLabel: "Suggested questions", followUpLabel: "Follow-up questions",
    scanLeaf: "📷 Scan Leaf", addPhoto: "Add a photo", liveCamera: "Live Camera", galleryUpload: "Upload Photo",
    capturePhoto: "Capture Photo", switchCamera: "Switch Camera", closeCamera: "Close camera",
    cameraStarting: "Starting camera…", cameraNotReady: "Camera is not ready yet. Try again.",
    cameraFallback: "Live camera is unavailable; opening the photo picker.",
    selectedImage: "Selected crop photo",
    removeImage: "Remove photo", imageProcessing: "Preparing photo…",
    imageError: "Could not read or compress this photo. Try a JPEG, PNG, or WebP image.",
    imagePrompt: "Inspect this crop-leaf photo for likely pest or disease and severity. State uncertainty, give an organic remedy, and include a chemical dose per liter only if it is verified from the exact product label; otherwise do not guess.",
    shareWhatsapp: "📤 Share on WhatsApp",
  },
  kn: {
    title: "ಕೃಷಿಮಿತ್ರ AI", subtitle: "ಕೃಷಿ ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ", fab: "ಕೃಷಿಮಿತ್ರ AI ಕೇಳಿ",
    welcome: "ನಮಸ್ಕಾರ! ನಿಮ್ಮ ಬೆಳೆ, ಹವಾಮಾನ ಅಥವಾ ಕೃಷಿ ಕುರಿತು ಏನು ತಿಳಿಯಬೇಕು?",
    placeholder: "ನಿಮ್ಮ ಕೃಷಿ ಪ್ರಶ್ನೆಯನ್ನು ಬರೆಯಿರಿ…", listening: "ನಿಮ್ಮ ಮಾತು ಕೇಳುತ್ತಿದ್ದೇನೆ…",
    mic: "ಮಾತನಾಡಲು ಪ್ರಾರಂಭಿಸಿ", stopListening: "ಮಾತು ನಿಲ್ಲಿಸಿ", send: "ಕಳುಹಿಸಿ",
    close: "ಸಹಾಯಕವನ್ನು ಮುಚ್ಚಿ", typing: "ಉತ್ತರ ಬರೆಯುತ್ತಿದೆ…",
    speechUnavailable: "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ.",
    speechError: "ಧ್ವನಿ ಪ್ಲೇ ಆಗಲಿಲ್ಲ. ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನ ಆಡಿಯೊ ಸೆಟ್ಟಿಂಗ್ ಪರಿಶೀಲಿಸಿ.",
    assistantError: "ಈಗ ಉತ್ತರ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    missingKey: "AI ಸೇವೆ ಸಿದ್ಧವಾಗಿಲ್ಲ. ನಿರ್ವಾಹಕರು GEMINI_API_KEY ಹೊಂದಿಸಬೇಕು.",
    microphoneError: "ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನೀಡಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.", voiceOn: "🔊 ಧ್ವನಿ ಆನ್",
    mute: "🔇 ಮ್ಯೂಟ್", listen: "🔊 ಕೇಳಿ", stop: "⏹ ನಿಲ್ಲಿಸಿ", language: "AI ಭಾಷೆ",
    quickAskLabel: "ಸೂಚಿಸಿದ ಪ್ರಶ್ನೆಗಳು", followUpLabel: "ಮುಂದಿನ ಪ್ರಶ್ನೆಗಳು",
    scanLeaf: "📷 ಎಲೆ ಪರೀಕ್ಷಿಸಿ", addPhoto: "ಫೋಟೋ ಸೇರಿಸಿ", liveCamera: "ಲೈವ್ ಕ್ಯಾಮೆರಾ", galleryUpload: "ಫೋಟೋ ಅಪ್‌ಲೋಡ್",
    capturePhoto: "ಫೋಟೋ ತೆಗೆಯಿರಿ", switchCamera: "ಕ್ಯಾಮೆರಾ ಬದಲಿಸಿ", closeCamera: "ಕ್ಯಾಮೆರಾ ಮುಚ್ಚಿ",
    cameraStarting: "ಕ್ಯಾಮೆರಾ ಆರಂಭವಾಗುತ್ತಿದೆ…", cameraNotReady: "ಕ್ಯಾಮೆರಾ ಇನ್ನೂ ಸಿದ್ಧವಾಗಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    cameraFallback: "ಲೈವ್ ಕ್ಯಾಮೆರಾ ಲಭ್ಯವಿಲ್ಲ. ಫೋಟೋ ಆಯ್ಕೆ ತೆರೆಯಲಾಗುತ್ತಿದೆ.",
    selectedImage: "ಆಯ್ಕೆ ಮಾಡಿದ ಬೆಳೆ ಚಿತ್ರ",
    removeImage: "ಚಿತ್ರ ತೆಗೆದುಹಾಕಿ", imageProcessing: "ಚಿತ್ರ ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ…",
    imageError: "ಚಿತ್ರವನ್ನು ಓದಲು ಅಥವಾ ಕುಗ್ಗಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. JPEG, PNG ಅಥವಾ WebP ಚಿತ್ರ ಪ್ರಯತ್ನಿಸಿ.",
    imagePrompt: "ಈ ಬೆಳೆಯ ಎಲೆಯ ಚಿತ್ರದಲ್ಲಿ ಕಾಣುವ ಕೀಟ ಅಥವಾ ರೋಗ ಮತ್ತು ಅದರ ತೀವ್ರತೆಯನ್ನು ಗುರುತಿಸಿ. ಖಚಿತವಿಲ್ಲದಿದ್ದರೆ ತಿಳಿಸಿ, ಸಾವಯವ ಪರಿಹಾರ ನೀಡಿ; ನಿಖರ ಉತ್ಪನ್ನದ ಲೇಬಲ್‌ನಲ್ಲಿ ದೃಢಪಟ್ಟಿದ್ದರೆ ಮಾತ್ರ ಪ್ರತಿ ಲೀಟರ್ ರಾಸಾಯನಿಕ ಪ್ರಮಾಣ ಹೇಳಿ, ಇಲ್ಲದಿದ್ದರೆ ಊಹಿಸಬೇಡಿ.",
    shareWhatsapp: "📤 WhatsApp ಮೂಲಕ ಹಂಚಿ",
  },
  hi: {
    title: "कृषिमित्र AI", subtitle: "खेती से जुड़ा सवाल पूछें", fab: "कृषिमित्र AI से पूछें",
    welcome: "नमस्ते! आप अपनी फसल, मौसम या खेती के बारे में क्या जानना चाहते हैं?",
    placeholder: "खेती से जुड़ा सवाल लिखें…", listening: "आपकी बात सुन रहे हैं…",
    mic: "बोलना शुरू करें", stopListening: "सुनना बंद करें", send: "भेजें",
    close: "सहायक बंद करें", typing: "जवाब लिखा जा रहा है…",
    speechUnavailable: "इस ब्राउज़र में आवाज़ पहचान उपलब्ध नहीं है। कृपया टाइप करें।",
    speechError: "आवाज़ नहीं चल सकी। ऑडियो सेटिंग जाँचकर फिर कोशिश करें।",
    assistantError: "अभी जवाब नहीं मिल सका। कृपया थोड़ी देर बाद फिर कोशिश करें।",
    missingKey: "AI सेवा तैयार नहीं है। व्यवस्थापक को GEMINI_API_KEY सेट करना होगा।",
    microphoneError: "माइक्रोफ़ोन की अनुमति दें और फिर कोशिश करें।", voiceOn: "🔊 आवाज़ चालू",
    mute: "🔇 म्यूट", listen: "🔊 सुनें", stop: "⏹ रोकें", language: "AI भाषा",
    quickAskLabel: "सुझाए गए सवाल", followUpLabel: "आगे के सवाल",
    scanLeaf: "📷 पत्ती की जाँच करें", addPhoto: "फ़ोटो जोड़ें", liveCamera: "लाइव कैमरा", galleryUpload: "फ़ोटो अपलोड करें",
    capturePhoto: "तस्वीर लें", switchCamera: "कैमरा बदलें", closeCamera: "कैमरा बंद करें",
    cameraStarting: "कैमरा शुरू हो रहा है…", cameraNotReady: "कैमरा अभी तैयार नहीं है। फिर कोशिश करें।",
    cameraFallback: "लाइव कैमरा उपलब्ध नहीं है; फोटो चुनने का विकल्प खोल रहे हैं।",
    selectedImage: "चुनी गई फसल की तस्वीर",
    removeImage: "तस्वीर हटाएँ", imageProcessing: "तस्वीर तैयार हो रही है…",
    imageError: "तस्वीर पढ़ या छोटा नहीं कर सके। JPEG, PNG या WebP तस्वीर आज़माएँ।",
    imagePrompt: "इस पत्ती की तस्वीर में संभावित कीट या रोग और उसकी गंभीरता पहचानें। अनिश्चितता बताएँ, जैविक उपाय सुझाएँ, और प्रति लीटर रासायनिक मात्रा केवल सही उत्पाद के लेबल से पुष्टि होने पर दें; अनुमान न लगाएँ।",
    shareWhatsapp: "📤 WhatsApp पर साझा करें",
  },
  te: {
    title: "కృషిమిత్ర AI", subtitle: "వ్యవసాయ ప్రశ్న అడగండి", fab: "కృషిమిత్ర AIని అడగండి",
    welcome: "నమస్కారం! మీ పంటలు, వాతావరణం లేదా వ్యవసాయం గురించి ఏమి తెలుసుకోవాలి?",
    placeholder: "మీ వ్యవసాయ ప్రశ్నను టైప్ చేయండి…", listening: "మీ మాట వింటున్నాను…",
    mic: "మాట్లాడటం ప్రారంభించండి", stopListening: "వినడం ఆపండి", send: "పంపండి",
    close: "సహాయకుడిని మూసివేయండి", typing: "సమాధానం రాస్తోంది…",
    speechUnavailable: "ఈ బ్రౌజర్‌లో మాట గుర్తింపు అందుబాటులో లేదు. దయచేసి టైప్ చేయండి.",
    speechError: "ఆడియో ప్లే కాలేదు. ఆడియో సెట్టింగ్‌లను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.",
    assistantError: "ఇప్పుడు సమాధానం పొందలేకపోయాం. కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.",
    missingKey: "AI సేవ సిద్ధంగా లేదు. నిర్వాహకుడు GEMINI_API_KEY సెట్ చేయాలి.",
    microphoneError: "మైక్రోఫోన్ అనుమతి ఇచ్చి మళ్లీ ప్రయత్నించండి.", voiceOn: "🔊 వాయిస్ ఆన్",
    mute: "🔇 మ్యూట్", listen: "🔊 వినండి", stop: "⏹ ఆపండి", language: "AI భాష",
    quickAskLabel: "సూచించిన ప్రశ్నలు", followUpLabel: "తదుపరి ప్రశ్నలు",
    scanLeaf: "📷 ఆకు పరీక్షించండి", addPhoto: "ఫోటోను జోడించండి", liveCamera: "లైవ్ కెమెరా", galleryUpload: "ఫోటోను అప్‌లోడ్ చేయండి",
    capturePhoto: "ఫోటో తీయండి", switchCamera: "కెమెరా మార్చండి", closeCamera: "కెమెరా మూసివేయండి",
    cameraStarting: "కెమెరా ప్రారంభమవుతోంది…", cameraNotReady: "కెమెరా ఇంకా సిద్ధంగా లేదు. మళ్లీ ప్రయత్నించండి.",
    cameraFallback: "లైవ్ కెమెరా అందుబాటులో లేదు; ఫోటో ఎంపికను తెరుస్తున్నాం.",
    selectedImage: "ఎంచుకున్న పంట చిత్రం",
    removeImage: "చిత్రాన్ని తీసివేయండి", imageProcessing: "చిత్రాన్ని సిద్ధం చేస్తోంది…",
    imageError: "చిత్రాన్ని చదవడం లేదా చిన్నదిగా చేయడం సాధ్యం కాలేదు. JPEG, PNG లేదా WebP చిత్రాన్ని ప్రయత్నించండి.",
    imagePrompt: "ఈ ఆకు చిత్రంలో కనిపించే అవకాశం ఉన్న పురుగు లేదా తెగులును, దాని తీవ్రతను గుర్తించండి. అనిశ్చితిని చెప్పి సేంద్రీయ పరిష్కారం ఇవ్వండి; ఖచ్చితమైన ఉత్పత్తి లేబుల్‌తో నిర్ధారించినప్పుడే లీటరుకు రసాయన మోతాదు చెప్పండి, ఊహించవద్దు.",
    shareWhatsapp: "📤 WhatsAppలో పంచుకోండి",
  },
  ta: {
    title: "கிருஷிமித்ரா AI", subtitle: "விவசாயக் கேள்வியைக் கேளுங்கள்", fab: "கிருஷிமித்ரா AI-யைக் கேளுங்கள்",
    welcome: "வணக்கம்! உங்கள் பயிர்கள், வானிலை அல்லது விவசாயம் பற்றி என்ன தெரிந்துகொள்ள விரும்புகிறீர்கள்?",
    placeholder: "உங்கள் விவசாயக் கேள்வியைத் தட்டச்சு செய்யுங்கள்…", listening: "உங்கள் பேச்சைக் கேட்கிறேன்…",
    mic: "பேசத் தொடங்குங்கள்", stopListening: "கேட்பதை நிறுத்துங்கள்", send: "அனுப்பு",
    close: "உதவியாளரை மூடுங்கள்", typing: "பதில் எழுதப்படுகிறது…",
    speechUnavailable: "இந்த உலாவியில் பேச்சு அறிதல் இல்லை. தயவுசெய்து தட்டச்சு செய்யுங்கள்.",
    speechError: "ஒலியை இயக்க முடியவில்லை. ஒலி அமைப்புகளைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.",
    assistantError: "இப்போது பதிலைப் பெற முடியவில்லை. சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.",
    missingKey: "AI சேவை அமைக்கப்படவில்லை. நிர்வாகி GEMINI_API_KEY-ஐ அமைக்க வேண்டும்.",
    microphoneError: "ஒலிவாங்கி அனுமதியை வழங்கி மீண்டும் முயற்சிக்கவும்.", voiceOn: "🔊 குரல் இயக்கு",
    mute: "🔇 ஒலியடக்கு", listen: "🔊 கேளுங்கள்", stop: "⏹ நிறுத்து", language: "AI மொழி",
    quickAskLabel: "பரிந்துரைக்கப்பட்ட கேள்விகள்", followUpLabel: "தொடர்புடைய கேள்விகள்",
    scanLeaf: "📷 இலையைப் பரிசோதிக்கவும்", addPhoto: "படத்தைச் சேர்க்கவும்", liveCamera: "நேரலை கேமரா", galleryUpload: "படத்தைப் பதிவேற்றவும்",
    capturePhoto: "படம் எடுக்கவும்", switchCamera: "கேமராவை மாற்று", closeCamera: "கேமராவை மூடு",
    cameraStarting: "கேமரா தொடங்குகிறது…", cameraNotReady: "கேமரா இன்னும் தயாராகவில்லை. மீண்டும் முயற்சிக்கவும்.",
    cameraFallback: "நேரலை கேமரா இல்லை; படத் தேர்வைத் திறக்கிறோம்.",
    selectedImage: "தேர்ந்தெடுத்த பயிர்ப் படம்",
    removeImage: "படத்தை அகற்று", imageProcessing: "படம் தயாராகிறது…",
    imageError: "படத்தைப் படிக்கவோ சுருக்கவோ முடியவில்லை. JPEG, PNG அல்லது WebP படத்தை முயற்சிக்கவும்.",
    imagePrompt: "இந்த இலைப் படத்தில் சாத்தியமான பூச்சி அல்லது நோயையும் அதன் தீவிரத்தையும் கண்டறியுங்கள். உறுதியின்மையைக் கூறி இயற்கைத் தீர்வை வழங்குங்கள்; சரியான தயாரிப்பின் லேபிளில் உறுதிப்படுத்தப்பட்டால் மட்டுமே ஒரு லிட்டருக்கான வேதியியல் அளவைக் கூறுங்கள்; ஊகிக்க வேண்டாம்.",
    shareWhatsapp: "📤 WhatsApp-ல் பகிரவும்",
  },
  mr: {
    title: "कृषिमित्र AI", subtitle: "शेतीविषयी प्रश्न विचारा", fab: "कृषिमित्र AI ला विचारा",
    welcome: "नमस्कार! तुमची पिके, हवामान किंवा शेतीबद्दल काय जाणून घ्यायचे आहे?",
    placeholder: "तुमचा शेतीविषयक प्रश्न लिहा…", listening: "तुमचे बोलणे ऐकत आहे…",
    mic: "बोलायला सुरुवात करा", stopListening: "ऐकणे थांबवा", send: "पाठवा",
    close: "सहाय्यक बंद करा", typing: "उत्तर लिहित आहे…",
    speechUnavailable: "या ब्राउझरमध्ये आवाज ओळख उपलब्ध नाही. कृपया टाइप करा.",
    speechError: "आवाज ऐकू आला नाही. ऑडिओ सेटिंग तपासून पुन्हा प्रयत्न करा.",
    assistantError: "आत्ता उत्तर मिळू शकले नाही. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.",
    missingKey: "AI सेवा तयार नाही. प्रशासकाने GEMINI_API_KEY सेट करणे आवश्यक आहे.",
    microphoneError: "मायक्रोफोनची परवानगी द्या आणि पुन्हा प्रयत्न करा.", voiceOn: "🔊 आवाज सुरू",
    mute: "🔇 म्यूट", listen: "🔊 ऐका", stop: "⏹ थांबवा", language: "AI भाषा",
    quickAskLabel: "सुचवलेले प्रश्न", followUpLabel: "पुढील प्रश्न",
    scanLeaf: "📷 पान तपासा", addPhoto: "फोटो जोडा", liveCamera: "लाइव्ह कॅमेरा", galleryUpload: "फोटो अपलोड करा",
    capturePhoto: "फोटो काढा", switchCamera: "कॅमेरा बदला", closeCamera: "कॅमेरा बंद करा",
    cameraStarting: "कॅमेरा सुरू होत आहे…", cameraNotReady: "कॅमेरा अजून तयार नाही. पुन्हा प्रयत्न करा.",
    cameraFallback: "लाइव्ह कॅमेरा उपलब्ध नाही; फोटो निवडण्याचा पर्याय उघडत आहे.",
    selectedImage: "निवडलेला पिकाचा फोटो",
    removeImage: "फोटो काढा", imageProcessing: "फोटो तयार करत आहे…",
    imageError: "फोटो वाचता किंवा लहान करता आला नाही. JPEG, PNG किंवा WebP फोटो वापरून पाहा.",
    imagePrompt: "या पानाच्या फोटोतील संभाव्य कीड किंवा रोग आणि त्याची तीव्रता ओळखा. अनिश्चितता सांगा, सेंद्रिय उपाय द्या; अचूक उत्पादनाच्या लेबलवरून खात्री झाल्यासच प्रति लिटर रासायनिक मात्रा सांगा, अंदाज लावू नका.",
    shareWhatsapp: "📤 WhatsApp वर शेअर करा",
  },
} satisfies Record<Language, Record<string, string>>;

const quickAskQuestions: Record<Language, string[]> = {
  en: [
    "What is today's weather and rain advice for my farm?",
    "Which fertilizer is best for ragi or paddy right now?",
    "How can I control leaf spot or crop pests?",
    "What are the current mandi rates and profit tips?",
  ],
  kn: [
    "ಇಂದಿನ ಹವಾಮಾನ ಮತ್ತು ಮಳೆ ಕುರಿತು ನನ್ನ ಹೊಲಕ್ಕೆ ಸಲಹೆ ನೀಡಿ",
    "ರಾಗಿ ಅಥವಾ ಭತ್ತಕ್ಕೆ ಈಗ ಯಾವ ಗೊಬ್ಬರ ಉತ್ತಮ?",
    "ಎಲೆ ಚುಕ್ಕೆ ರೋಗ ಅಥವಾ ಬೆಳೆ ಕೀಟಗಳನ್ನು ಹೇಗೆ ನಿಯಂತ್ರಿಸಲಿ?",
    "ಈಗಿನ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು ಮತ್ತು ಲಾಭದ ಸಲಹೆ ತಿಳಿಸಿ",
  ],
  hi: [
    "आज के मौसम और बारिश के लिए मेरे खेत को क्या सलाह है?",
    "रागी या धान के लिए अभी कौन-सी खाद अच्छी है?",
    "पत्ती के धब्बे या फसल के कीटों को कैसे रोकूँ?",
    "मंडी के आज के भाव और मुनाफ़े के उपाय क्या हैं?",
  ],
  te: [
    "ఈరోజు వాతావరణం, వర్షం గురించి నా పొలానికి సలహా ఏమిటి?",
    "రాగి లేదా వరికి ఇప్పుడు ఏ ఎరువు మంచిది?",
    "ఆకు మచ్చ లేదా పంట పురుగులను ఎలా నియంత్రించాలి?",
    "ప్రస్తుత మార్కెట్ ధరలు, లాభం పెంచే మార్గాలు ఏమిటి?",
  ],
  ta: [
    "இன்றைய வானிலை மற்றும் மழைக்கு என் வயலுக்கான ஆலோசனை என்ன?",
    "கேழ்வரகு அல்லது நெல்லுக்கு இப்போது எந்த உரம் சிறந்தது?",
    "இலைப்புள்ளி நோய் அல்லது பயிர்ப் பூச்சிகளை எப்படிக் கட்டுப்படுத்துவது?",
    "இன்றைய சந்தை விலை மற்றும் லாபத்திற்கான வழிகள் என்ன?",
  ],
  mr: [
    "आजच्या हवामान आणि पावसासाठी माझ्या शेताला काय सल्ला आहे?",
    "नाचणी किंवा भातासाठी सध्या कोणते खत चांगले?",
    "पानांवरील ठिपके किंवा पिकावरील किडी कशा रोखू?",
    "आजचे बाजारभाव आणि नफ्याचे उपाय काय आहेत?",
  ],
};

const followUpQuestions: Record<Language, Record<FollowUpTopic, string[]>> = {
  en: {
    weather: ["Should I irrigate today?", "What should I do before heavy rain?"],
    inputs: ["How much should I apply per acre?", "When should I apply the next dose?"],
    pests: ["How can I identify it early?", "How do I stop it from spreading?"],
    market: ["Should I sell now or wait?", "Which costs should I include in my profit?"],
    general: ["What should I check this week?", "What is the next step for this crop?"],
  },
  kn: {
    weather: ["ಇಂದು ನೀರು ಹಾಯಿಸಬೇಕೇ?", "ಭಾರಿ ಮಳೆಯ ಮೊದಲು ಏನು ಮಾಡಬೇಕು?"],
    inputs: ["ಪ್ರತಿ ಎಕರೆಗೆ ಎಷ್ಟು ಹಾಕಬೇಕು?", "ಮುಂದಿನ ಬಾರಿ ಯಾವಾಗ ಹಾಕಬೇಕು?"],
    pests: ["ಇದನ್ನು ಆರಂಭದಲ್ಲೇ ಹೇಗೆ ಗುರುತಿಸಲಿ?", "ಇದು ಹರಡುವುದನ್ನು ಹೇಗೆ ತಡೆಯಲಿ?"],
    market: ["ಈಗ ಮಾರಬೇಕೇ ಅಥವಾ ಕಾಯಬೇಕೇ?", "ಲಾಭದ ಲೆಕ್ಕಕ್ಕೆ ಯಾವ ವೆಚ್ಚ ಸೇರಿಸಬೇಕು?"],
    general: ["ಈ ವಾರ ಏನು ಪರಿಶೀಲಿಸಬೇಕು?", "ಈ ಬೆಳೆಗೆ ಮುಂದಿನ ಹಂತವೇನು?"],
  },
  hi: {
    weather: ["क्या आज सिंचाई करूँ?", "भारी बारिश से पहले क्या करना चाहिए?"],
    inputs: ["प्रति एकड़ कितनी मात्रा डालूँ?", "अगली बार कब डालना चाहिए?"],
    pests: ["इसे शुरुआती अवस्था में कैसे पहचानूँ?", "इसे फैलने से कैसे रोकूँ?"],
    market: ["अभी बेचूँ या इंतज़ार करूँ?", "मुनाफ़े में कौन-से खर्च जोड़ूँ?"],
    general: ["इस हफ्ते क्या जाँचूँ?", "इस फसल के लिए अगला कदम क्या है?"],
  },
  te: {
    weather: ["ఈరోజు నీరు పెట్టాలా?", "భారీ వర్షానికి ముందు ఏమి చేయాలి?"],
    inputs: ["ఒక్కో ఎకరానికి ఎంత వేయాలి?", "తర్వాత ఎప్పుడు వేయాలి?"],
    pests: ["దీన్ని మొదట్లోనే ఎలా గుర్తించాలి?", "ఇది వ్యాపించకుండా ఎలా ఆపాలి?"],
    market: ["ఇప్పుడే అమ్మాలా లేదా వేచి ఉండాలా?", "లాభంలో ఏ ఖర్చులు కలపాలి?"],
    general: ["ఈ వారం ఏమి పరిశీలించాలి?", "ఈ పంటకు తదుపరి చర్య ఏమిటి?"],
  },
  ta: {
    weather: ["இன்று நீர் பாய்ச்சலாமா?", "கனமழைக்கு முன் என்ன செய்ய வேண்டும்?"],
    inputs: ["ஏக்கருக்கு எவ்வளவு இட வேண்டும்?", "அடுத்த முறை எப்போது இட வேண்டும்?"],
    pests: ["இதன் தொடக்க அறிகுறிகளை எப்படி கண்டறிவது?", "இது பரவாமல் எப்படி தடுப்பது?"],
    market: ["இப்போது விற்கலாமா அல்லது காத்திருக்கலாமா?", "லாபக் கணக்கில் எந்தச் செலவுகளைச் சேர்க்க வேண்டும்?"],
    general: ["இந்த வாரம் எதைச் சரிபார்க்க வேண்டும்?", "இந்தப் பயிருக்கு அடுத்த நடவடிக்கை என்ன?"],
  },
  mr: {
    weather: ["आज सिंचन करावे का?", "मुसळधार पावसापूर्वी काय करावे?"],
    inputs: ["प्रति एकर किती द्यावे?", "पुढची मात्रा कधी द्यावी?"],
    pests: ["सुरुवातीची लक्षणे कशी ओळखू?", "याचा प्रसार कसा रोखू?"],
    market: ["आता विकावे की थांबावे?", "नफ्याच्या हिशेबात कोणते खर्च धरावेत?"],
    general: ["या आठवड्यात काय तपासावे?", "या पिकासाठी पुढची कृती काय?"],
  },
};

const followUpTopicRules: [FollowUpTopic, RegExp][] = [
  ["pests", /pest|disease|spot|insect|fung|blight|ಕೀಟ|ರೋಗ|ಚುಕ್ಕೆ|ಹುಳು|कीट|रोग|धब्ब|फफूंद|తెగులు|పురుగు|మచ్చ|நோய்|பூச்சி|புள்ளி|कीड|किड|ठिपक|बुरशी/iu],
  ["market", /mandi|market|rate|price|profit|sell|ಮಾರುಕಟ್ಟೆ|ಬೆಲೆ|ಮಂಡಿ|ಲಾಭ|ಮಾರಾಟ|बाज़ार|मंडी|भाव|कीमत|मुनाफ़ा|ధర|లాభం|అమ్మ|சந்தை|விலை|லாப|விற்க|बाजार|दर|नफा|विक/iu],
  ["weather", /weather|rain|forecast|irrigat|water|ಹವಾಮಾನ|ಮಳೆ|ನೀರಾವರಿ|ನೀರು|मौसम|बारिश|वर्षा|सिंचाई|వాతావరణం|వర్షం|నీరు|నీటిపారుదల|வானிலை|மழை|நீர்|நீர்ப்பாசனம்|हवामान|पाऊस|पर्जन्य|सिंचन/iu],
  ["inputs", /fertiliz|manure|compost|soil|nutrient|seed|ಗೊಬ್ಬರ|ಮಣ್ಣು|ಪೋಷಕ|बीज|खाद|उर्वरक|मिट्टी|ఎరువు|నేల|పోషక|உரம்|மண்|ஊட்டச்சத்து|माती|खत|बियाणे/iu],
];

function getFollowUpTopic(text: string): FollowUpTopic {
  const topic = followUpTopicRules.find(([, pattern]) => pattern.test(text));
  return topic?.[0] ?? "general";
}

export default function KrishiAssistant({
  language,
  onLanguageChange,
  weatherContext,
  marketContext,
  promptRequest,
}: {
  language: Language;
  onLanguageChange: (language: Language) => void;
  weatherContext: AssistantWeatherContext | null;
  marketContext: AssistantMarketContext | null;
  promptRequest?: { id: number; prompt: string; scanLeaf?: boolean } | null;
}) {
  const [assistantLanguage, setAssistantLanguage] = useState(language);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<number | null>(null);
  const [selectedImage, setSelectedImage] = useState<PreparedImage | null>(null);
  const [compressingImage, setCompressingImage] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<CameraFacingMode>("environment");
  const [cameraMessage, setCameraMessage] = useState("");
  const [attachmentMenuOpen, setAttachmentMenuOpen] = useState(false);
  const [error, setError] = useState("");
  const [fabPosition, setFabPosition] = useState<AssistantFabPosition | null>(readAssistantFabPosition);
  const [fabDragging, setFabDragging] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const fabDragRef = useRef<AssistantFabDrag | null>(null);
  const suppressFabClickRef = useRef(false);
  const attachmentMenuRef = useRef<HTMLDivElement>(null);
  const attachmentTriggerRef = useRef<HTMLButtonElement>(null);
  const attachmentCameraOptionRef = useRef<HTMLButtonElement>(null);
  const cameraModalRef = useRef<HTMLDivElement>(null);
  const cameraCloseRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<Recognition | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const cameraRequestId = useRef(0);
  const imageSelectionId = useRef(0);
  const messageId = useRef(0);
  const voiceEnabledRef = useRef(true);
  const speechPlayerRef = useRef<ReturnType<typeof createSpeechPlayer> | null>(null);
  const strings = copy[assistantLanguage];
  const locale = localeForLanguage(assistantLanguage);
  const quickQuestions = quickAskQuestions[assistantLanguage];

  useLayoutEffect(() => {
    const button = fabRef.current;
    if (!button) return;
    const rect = button.getBoundingClientRect();
    const defaultPosition = {
      x: window.innerWidth - rect.width - 16,
      y: window.innerHeight - rect.height - 84,
    };
    const position = clampAssistantFabPosition(fabPosition ?? defaultPosition, rect.width, rect.height);
    if (!fabPosition || position.x !== fabPosition.x || position.y !== fabPosition.y) {
      setFabPosition(position);
    }
    if (fabPosition && (position.x !== fabPosition.x || position.y !== fabPosition.y)) {
      saveAssistantFabPosition(position);
    }
  }, [fabPosition, strings.fab]);

  useEffect(() => {
    function clampFabAfterResize() {
      const button = fabRef.current;
      if (!button) return;
      const rect = button.getBoundingClientRect();
      setFabPosition((current) => clampAssistantFabPosition(current ?? {
        x: window.innerWidth - rect.width - 16,
        y: window.innerHeight - rect.height - 84,
      }, rect.width, rect.height));
    }
    window.addEventListener("resize", clampFabAfterResize);
    return () => window.removeEventListener("resize", clampFabAfterResize);
  }, []);

  useEffect(() => setAssistantLanguage(language), [language]);

  useEffect(() => {
    if (!promptRequest) return;
    setInput(promptRequest.prompt);
    setError("");
    setOpen(true);
    if (promptRequest.scanLeaf) setAttachmentMenuOpen(true);
  }, [promptRequest]);

  useEffect(() => {
    const player = createSpeechPlayer(
      locale,
      (_speaking, activeMessageId) => setSpeakingMessageId(activeMessageId),
      () => setError(copy[assistantLanguage].speechError),
    );
    speechPlayerRef.current = player;
    return () => {
      player.stop();
      if (speechPlayerRef.current === player) speechPlayerRef.current = null;
    };
  }, [assistantLanguage, locale]);

  useEffect(() => {
    if (open) panelRef.current?.focus();
  }, [open]);

  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => () => {
    recognitionRef.current?.abort();
    speechPlayerRef.current?.stop();
    cameraRequestId.current += 1;
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    cameraStreamRef.current = null;
  }, []);

  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (cameraOpen) closeCamera();
      else if (attachmentMenuOpen) {
        setAttachmentMenuOpen(false);
        attachmentTriggerRef.current?.focus();
      } else closeAssistant();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open, cameraOpen, attachmentMenuOpen]);

  useEffect(() => {
    if (cameraOpen) cameraCloseRef.current?.focus();
    else attachmentTriggerRef.current?.focus();
  }, [cameraOpen]);

  useEffect(() => {
    if (attachmentMenuOpen) attachmentCameraOptionRef.current?.focus();
  }, [attachmentMenuOpen]);

  useEffect(() => {
    if (!attachmentMenuOpen) return;
    function closeOnOutsidePointer(event: PointerEvent) {
      if (event.target instanceof Node && !attachmentMenuRef.current?.contains(event.target)) {
        setAttachmentMenuOpen(false);
      }
    }
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [attachmentMenuOpen]);

  useEffect(() => {
    const video = videoRef.current;
    const stream = cameraStreamRef.current;
    if (cameraOpen && video && stream) video.srcObject = stream;
    return () => {
      if (video && video.srcObject === stream) video.srcObject = null;
    };
  }, [cameraOpen, cameraReady]);

  function closeAssistant() {
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    setListening(false);
    speechPlayerRef.current?.stop();
    closeCamera();
    setAttachmentMenuOpen(false);
    setOpen(false);
    fabRef.current?.focus();
  }

  function keepFocusInDialog(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab" || !panelRef.current) return;
    const focusable = panelRef.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function keepCameraFocus(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab" || !cameraModalRef.current) return;
    event.stopPropagation();
    const focusable = cameraModalRef.current.querySelectorAll<HTMLButtonElement>("button:not([disabled])");
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function startListening() {
    const SpeechRecognition = (window as RecognitionWindow).SpeechRecognition
      ?? (window as RecognitionWindow).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError(strings.speechUnavailable);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = locale;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognitionRef.current = recognition;
    recognition.onresult = (event) => {
      setInput(Array.from(event.results).map((result) => result[0].transcript).join(" "));
    };
    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "audio-capture") {
        setError(strings.microphoneError);
      } else if (event.error !== "no-speech" && event.error !== "aborted") {
        setError(strings.speechUnavailable);
      }
    };
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      setListening(false);
    };

    setError("");
    setListening(true);
    try {
      recognition.start();
    } catch (caught) {
      console.error("Could not start speech recognition.", caught);
      recognitionRef.current = null;
      setListening(false);
      setError(strings.speechUnavailable);
    }
  }

  function toggleListening() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    startListening();
  }

  function toggleSpeech(message: Message) {
    if (speakingMessageId === message.id) {
      speechPlayerRef.current?.stop();
      return;
    }
    setError("");
    setSpeakingMessageId(message.id);
    void speechPlayerRef.current?.play(message.text, message.id);
  }

  function stopCameraStream() {
    cameraRequestId.current += 1;
    const stream = cameraStreamRef.current;
    cameraStreamRef.current = null;
    stream?.getTracks().forEach((track) => track.stop());
    setCameraReady(false);
  }

  function closeCamera() {
    stopCameraStream();
    setCameraLoading(false);
    setCameraOpen(false);
    setCameraMessage("");
  }

  async function openLiveCamera(facing: CameraFacingMode = "environment") {
    stopCameraStream();
    const requestId = ++cameraRequestId.current;
    setCameraFacing(facing);
    setCameraOpen(true);
    setCameraLoading(true);
    setCameraMessage("");
    setError("");

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      setCameraOpen(false);
      setCameraLoading(false);
      setError(strings.cameraFallback);
      cameraInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing } },
        audio: false,
      });
      if (requestId !== cameraRequestId.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      cameraStreamRef.current = stream;
      setCameraLoading(false);
      setCameraReady(true);
    } catch (caught) {
      if (requestId !== cameraRequestId.current) return;
      console.warn("Live camera unavailable; falling back to image capture.", caught);
      setCameraOpen(false);
      setCameraLoading(false);
      setError(strings.cameraFallback);
      cameraInputRef.current?.click();
    }
  }

  function switchCamera() {
    void openLiveCamera(cameraFacing === "environment" ? "user" : "environment");
  }

  function chooseLiveCamera() {
    setAttachmentMenuOpen(false);
    void openLiveCamera();
  }

  function chooseGalleryUpload() {
    setAttachmentMenuOpen(false);
    imageInputRef.current?.click();
  }

  function prepareSelectedImage(file: File) {
    const selectionId = ++imageSelectionId.current;
    setSelectedImage(null);
    setCompressingImage(true);
    setError("");
    void prepareImage(file)
      .then((image) => {
        if (imageSelectionId.current === selectionId) setSelectedImage(image);
      })
      .catch((caught) => {
        console.error("Could not prepare the selected crop image.", caught);
        if (imageSelectionId.current === selectionId) setError(strings.imageError);
      })
      .finally(() => {
        if (imageSelectionId.current === selectionId) setCompressingImage(false);
      });
  }

  async function capturePhoto() {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      setCameraMessage(strings.cameraNotReady);
      return;
    }
    const requestId = cameraRequestId.current;

    const scale = Math.min(1, 1024 / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) {
      setCameraMessage(strings.imageError);
      return;
    }

    try {
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.75));
      if (requestId !== cameraRequestId.current) return;
      if (!blob) throw new Error("The camera frame could not be encoded.");
      closeCamera();
      prepareSelectedImage(new File([blob], `crop-${Date.now()}.jpg`, { type: "image/jpeg" }));
    } catch (caught) {
      console.error("Could not capture a crop photo.", caught);
      setCameraMessage(strings.imageError);
    }
  }

  function handleImageSelection(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    prepareSelectedImage(file);
  }

  function removeSelectedImage() {
    imageSelectionId.current += 1;
    setSelectedImage(null);
    setCompressingImage(false);
    if (imageInputRef.current) imageInputRef.current.value = "";
  }

  async function sendQuestion(event?: FormEvent, suggestedQuestion?: string) {
    event?.preventDefault();
    const question = (suggestedQuestion ?? input).trim() || (selectedImage ? strings.imagePrompt : "");
    if (!question || loading || compressingImage) return;

    recognitionRef.current?.stop();
    setListening(false);
    setError("");
    setInput("");
    const imageToSend = selectedImage;
    const userMessage: Message = { id: ++messageId.current, role: "user", text: question };
    const reply: Message = { id: ++messageId.current, role: "assistant", text: "" };
    setMessages((current) => [...current, userMessage, reply]);
    setLoading(true);
    const historyMessages = [...messages, userMessage].slice(-15);
    while (historyMessages[0]?.role === "assistant") historyMessages.shift();
    const history = historyMessages.map(({ role, text }) => ({ role, text }));

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history,
          language: assistantLanguage,
          context: { weather: weatherContext, market: marketContext },
          ...(imageToSend ? { image: { data: imageToSend.data, mimeType: imageToSend.mimeType } } : {}),
        }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as { error?: string } | null;
        setError(payload?.error === "missing_credentials" ? strings.missingKey : strings.assistantError);
        setMessages((current) => current.filter((message) => message.id !== reply.id));
        return;
      }
      if (!response.body) throw new Error("The assistant returned no response stream.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let completeReply = "";

      while (true) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done }).replace(/\r\n/g, "\n");
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const rawEvent of events) {
          const eventName = rawEvent.split("\n").find((line) => line.startsWith("event:"))?.slice(6).trim();
          const dataLine = rawEvent.split("\n").find((line) => line.startsWith("data:"));
          if (!dataLine) continue;
          const data = JSON.parse(dataLine.slice(5).trim()) as { text?: string; error?: string };
          if (eventName === "error") {
            setError(strings.assistantError);
            continue;
          }
          if (typeof data.text !== "string") continue;
          completeReply += data.text;
          setMessages((current) => current.map((message) =>
            message.id === reply.id ? { ...message, text: completeReply } : message,
          ));
        }
        if (done) break;
      }
      if (!completeReply.trim()) {
        setError(strings.assistantError);
        setMessages((current) => current.filter((message) => message.id !== reply.id));
      } else {
        if (imageToSend) setSelectedImage(null);
        const followUpTopic = getFollowUpTopic(`${question} ${completeReply}`);
        setMessages((current) => current.map((message) =>
          message.id === reply.id ? { ...message, text: completeReply, followUpTopic } : message,
        ));
        if (voiceEnabledRef.current) {
          setSpeakingMessageId(reply.id);
          void speechPlayerRef.current?.play(completeReply, reply.id);
        }
      }
    } catch (caught) {
      console.error("Could not receive KrishiMitra AI response.", caught);
      setError(strings.assistantError);
      setMessages((current) => current.filter((message) => message.id !== reply.id));
    } finally {
      setLoading(false);
    }
  }

  function toggleVoice() {
    const enabled = !voiceEnabledRef.current;
    voiceEnabledRef.current = enabled;
    if (!enabled) speechPlayerRef.current?.stop();
    setVoiceEnabled(enabled);
  }

  function askSuggestedQuestion(question: string) {
    setInput(question);
    void sendQuestion(undefined, question);
  }

  function openLeafPhotoOptions() {
    setAttachmentMenuOpen(true);
  }

  function updateFabDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = fabDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(deltaX, deltaY) < 6) return;

    drag.moved = true;
    event.preventDefault();
    setFabDragging(true);
    const rect = event.currentTarget.getBoundingClientRect();
    drag.position = clampAssistantFabPosition({
      x: drag.originX + deltaX,
      y: drag.originY + deltaY,
    }, rect.width, rect.height);
    setFabPosition(drag.position);
  }

  function handleFabPointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    fabDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: rect.left,
      originY: rect.top,
      moved: false,
      position: { x: rect.left, y: rect.top },
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleFabPointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    updateFabDrag(event);
    const drag = fabDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    fabDragRef.current = null;
    setFabDragging(false);
    if (!drag.moved) return;
    setFabPosition(drag.position);
    saveAssistantFabPosition(drag.position);
    suppressFabClickRef.current = true;
    window.setTimeout(() => {
      suppressFabClickRef.current = false;
    }, 0);
  }

  return <>
    <button
      type="button"
      className={`krishi-ai-fab${fabDragging ? " is-dragging" : ""}`}
      style={fabPosition ? { left: fabPosition.x, top: fabPosition.y, right: "auto", bottom: "auto" } : undefined}
      onPointerDown={handleFabPointerDown}
      onPointerMove={updateFabDrag}
      onPointerUp={handleFabPointerUp}
      onPointerCancel={handleFabPointerUp}
      onClick={(event) => {
        if (suppressFabClickRef.current) {
          event.preventDefault();
          event.stopPropagation();
          suppressFabClickRef.current = false;
          return;
        }
        setOpen(true);
      }}
      draggable={false}
      ref={fabRef}
      aria-expanded={open}
      aria-controls="krishi-ai-dialog"
    >
      <span aria-hidden="true">✳</span>{strings.fab}
    </button>
    {open && <div className="krishi-ai-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) closeAssistant();
    }}>
      <input
        ref={imageInputRef}
        className="krishi-ai-file-input"
        type="file"
        accept="image/*"
        onChange={handleImageSelection}
        aria-label={strings.galleryUpload}
      />
      <input
        ref={cameraInputRef}
        className="krishi-ai-file-input"
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleImageSelection}
        aria-label={strings.liveCamera}
      />
      <section
        className="krishi-ai-dialog"
        id="krishi-ai-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="krishi-ai-title"
        tabIndex={-1}
        ref={panelRef}
        onKeyDown={keepFocusInDialog}
      >
        <header className="krishi-ai-header">
          <div className="krishi-ai-avatar" aria-hidden="true">✳</div>
          <div className="krishi-ai-heading"><h2 id="krishi-ai-title">{strings.title}</h2><p>{strings.subtitle}</p></div>
          <div className="krishi-ai-header-controls">
            <label className="krishi-ai-language">
              <span className="sr-only">{strings.language}</span>
              <select
                value={assistantLanguage}
                onChange={(event) => {
                  const nextLanguage = languageOptions.find((option) => option.code === event.target.value)?.code;
                  if (!nextLanguage) return;
                  setAssistantLanguage(nextLanguage);
                  onLanguageChange(nextLanguage);
                }}
                aria-label={strings.language}
              >
                {languageOptions.map((option) => <option value={option.code} key={option.code}>{option.name}</option>)}
              </select>
            </label>
            <button type="button" className={`krishi-ai-voice-toggle ${voiceEnabled ? "enabled" : ""}`} onClick={toggleVoice} aria-pressed={voiceEnabled}>
              {voiceEnabled ? strings.voiceOn : strings.mute}
            </button>
          </div>
          <button type="button" className="krishi-ai-close" onClick={closeAssistant} aria-label={strings.close}>×</button>
        </header>
        {cameraOpen && <div className="krishi-ai-camera-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeCamera();
        }}>
          <div
            className="krishi-ai-camera-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="krishi-ai-camera-title"
            ref={cameraModalRef}
            onKeyDown={keepCameraFocus}
          >
            <div className="krishi-ai-camera-header">
              <h3 id="krishi-ai-camera-title">{strings.liveCamera}</h3>
              <button type="button" ref={cameraCloseRef} onClick={closeCamera} aria-label={strings.closeCamera}>×</button>
            </div>
            <div className="krishi-ai-camera-viewfinder">
              <video ref={videoRef} autoPlay playsInline muted aria-label={strings.liveCamera} />
              <span className="krishi-ai-camera-frame" aria-hidden="true" />
              {cameraLoading && <div className="krishi-ai-camera-loading" role="status">
                <span className="spinner" />{strings.cameraStarting}
              </div>}
            </div>
            {cameraMessage && <p className="krishi-ai-camera-message" role="alert">{cameraMessage}</p>}
            <button
              type="button"
              className="krishi-ai-camera-capture"
              onClick={() => void capturePhoto()}
              disabled={!cameraReady || cameraLoading}
            >📸 {strings.capturePhoto}</button>
            <button
              type="button"
              className="krishi-ai-camera-switch"
              onClick={switchCamera}
              disabled={cameraLoading}
            >↻ {strings.switchCamera}</button>
          </div>
        </div>}
        <div className="krishi-ai-messages" ref={transcriptRef} aria-live="polite" aria-relevant="additions text">
          <article className="krishi-ai-message assistant" lang={locale}>
            <p>{strings.welcome}</p>
            <button type="button" className="krishi-ai-listen" onClick={() => toggleSpeech({ id: 0, role: "assistant", text: strings.welcome })}>
              {speakingMessageId === 0 ? <><span className="krishi-ai-wave" aria-hidden="true"><i /><i /><i /></span>{strings.stop}</> : strings.listen}
            </button>
          </article>
          {messages.map((message) => <article className={`krishi-ai-message ${message.role}`} key={message.id} lang={message.role === "assistant" ? locale : undefined}>
            {message.text ? <p>{message.text}</p> : <p className="krishi-ai-thinking">{strings.typing}</p>}
            {message.role === "assistant" && message.text && <div className="krishi-ai-message-actions">
              <button type="button" className="krishi-ai-listen" onClick={() => toggleSpeech(message)}>
                {speakingMessageId === message.id ? <><span className="krishi-ai-wave" aria-hidden="true"><i /><i /><i /></span>{strings.stop}</> : strings.listen}
              </button>
              <a className="krishi-ai-share" href={whatsappShareUrl(message.text)} target="_blank" rel="noopener noreferrer">
                {strings.shareWhatsapp}
              </a>
            </div>}
            {message.role === "assistant" && message.followUpTopic && <div className="krishi-ai-suggestions krishi-ai-followups" role="group" aria-label={strings.followUpLabel}>
              {followUpQuestions[assistantLanguage][message.followUpTopic].map((question) => <button
                type="button"
                className="krishi-ai-suggestion"
                key={question}
                disabled={loading}
                onClick={() => askSuggestedQuestion(question)}
              ><span className="krishi-ai-suggestion-icon" aria-hidden="true">✨</span><span>{question}</span></button>)}
            </div>}
          </article>)}
          {loading && messages[messages.length - 1]?.text && <span className="krishi-ai-cursor" aria-hidden="true" />}
        </div>
        {error && <p className="krishi-ai-error" role="status">{error}</p>}
        {messages.length === 0 && <div className="krishi-ai-suggestions krishi-ai-quick-asks" role="group" aria-label={strings.quickAskLabel}>
          {quickQuestions.map((question) => <button
            type="button"
            className="krishi-ai-suggestion"
            key={question}
            disabled={loading}
            onClick={() => askSuggestedQuestion(question)}
          ><span className="krishi-ai-suggestion-icon" aria-hidden="true">✨</span><span>{question}</span></button>)}
        </div>}
        {compressingImage && <p className="krishi-ai-image-status" role="status">{strings.imageProcessing}</p>}
        {selectedImage && <div className="krishi-ai-image-preview">
          <img src={selectedImage.preview} alt={strings.selectedImage} />
          <span>{strings.selectedImage}</span>
          <button type="button" onClick={removeSelectedImage} aria-label={strings.removeImage}>×</button>
        </div>}
        <button
          type="button"
          className="krishi-ai-scan-leaf"
          onClick={openLeafPhotoOptions}
          aria-expanded={attachmentMenuOpen}
          aria-controls="krishi-ai-attachment-menu"
          disabled={loading || compressingImage}
        >{strings.scanLeaf}</button>
        <form className="krishi-ai-compose" onSubmit={(event) => void sendQuestion(event)}>
          <button
            type="button"
            className={`krishi-ai-mic ${listening ? "listening" : ""}`}
            onClick={toggleListening}
            aria-label={listening ? strings.stopListening : strings.mic}
            aria-pressed={listening}
          >{listening ? "■" : "🎙"}</button>
          <div className="krishi-ai-attachment" ref={attachmentMenuRef}>
            <button
              ref={attachmentTriggerRef}
              type="button"
              className="krishi-ai-attachment-trigger"
              onClick={() => setAttachmentMenuOpen((isOpen) => !isOpen)}
              aria-label={strings.addPhoto}
              aria-expanded={attachmentMenuOpen}
              aria-controls="krishi-ai-attachment-menu"
              title={strings.addPhoto}
              disabled={loading || compressingImage}
            >📷</button>
            {attachmentMenuOpen && <div className="krishi-ai-attachment-menu" id="krishi-ai-attachment-menu" role="group" aria-label={strings.addPhoto}>
              <button type="button" ref={attachmentCameraOptionRef} onClick={chooseLiveCamera}>
                <span aria-hidden="true">📸</span>{strings.liveCamera}
              </button>
              <button type="button" onClick={chooseGalleryUpload}>
                <span aria-hidden="true">🖼️</span>{strings.galleryUpload}
              </button>
            </div>}
          </div>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={listening ? strings.listening : strings.placeholder}
            aria-label={strings.placeholder}
            disabled={loading}
          />
          <button type="submit" className="krishi-ai-send" disabled={(!input.trim() && !selectedImage) || loading || compressingImage}>{strings.send}</button>
        </form>
      </section>
    </div>}
  </>;
}
