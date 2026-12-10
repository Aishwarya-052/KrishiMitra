import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createSpeechPlayer } from "./speech";

type Language = "en" | "kn" | "hi" | "te" | "ta" | "mr";
type Message = { id: number; role: "user" | "assistant"; text: string };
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
  },
} satisfies Record<Language, Record<string, string>>;

export default function KrishiAssistant({ language }: { language: Language }) {
  const [assistantLanguage, setAssistantLanguage] = useState(language);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const panelRef = useRef<HTMLElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<Recognition | null>(null);
  const messageId = useRef(0);
  const voiceEnabledRef = useRef(true);
  const speechPlayerRef = useRef<ReturnType<typeof createSpeechPlayer> | null>(null);
  const strings = copy[assistantLanguage];
  const locale = localeForLanguage(assistantLanguage);

  useEffect(() => setAssistantLanguage(language), [language]);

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
  }, []);

  useEffect(() => {
    if (!open) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") closeAssistant();
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  function closeAssistant() {
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    setListening(false);
    speechPlayerRef.current?.stop();
    setOpen(false);
    fabRef.current?.focus();
  }

  function keepFocusInDialog(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab" || !panelRef.current) return;
    const focusable = panelRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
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

  async function sendQuestion(event?: FormEvent) {
    event?.preventDefault();
    const question = input.trim();
    if (!question || loading) return;

    recognitionRef.current?.stop();
    setListening(false);
    setError("");
    setInput("");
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
        body: JSON.stringify({ messages: history, language: assistantLanguage }),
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
      } else if (voiceEnabledRef.current) {
        setSpeakingMessageId(reply.id);
        void speechPlayerRef.current?.play(completeReply, reply.id);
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

  return <>
    <button
      type="button"
      className="krishi-ai-fab"
      onClick={() => setOpen(true)}
      ref={fabRef}
      aria-expanded={open}
      aria-controls="krishi-ai-dialog"
    >
      <span aria-hidden="true">✳</span>{strings.fab}
    </button>
    {open && <div className="krishi-ai-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) closeAssistant();
    }}>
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
                onChange={(event) => setAssistantLanguage(event.target.value as Language)}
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
        <div className="krishi-ai-messages" ref={transcriptRef} aria-live="polite" aria-relevant="additions text">
          <article className="krishi-ai-message assistant" lang={locale}>
            <p>{strings.welcome}</p>
            <button type="button" className="krishi-ai-listen" onClick={() => toggleSpeech({ id: 0, role: "assistant", text: strings.welcome })}>
              {speakingMessageId === 0 ? <><span className="krishi-ai-wave" aria-hidden="true"><i /><i /><i /></span>{strings.stop}</> : strings.listen}
            </button>
          </article>
          {messages.map((message) => <article className={`krishi-ai-message ${message.role}`} key={message.id} lang={message.role === "assistant" ? locale : undefined}>
            {message.text ? <p>{message.text}</p> : <p className="krishi-ai-thinking">{strings.typing}</p>}
            {message.role === "assistant" && message.text && <button type="button" className="krishi-ai-listen" onClick={() => toggleSpeech(message)}>
              {speakingMessageId === message.id ? <><span className="krishi-ai-wave" aria-hidden="true"><i /><i /><i /></span>{strings.stop}</> : strings.listen}
            </button>}
          </article>)}
          {loading && messages[messages.length - 1]?.text && <span className="krishi-ai-cursor" aria-hidden="true" />}
        </div>
        {error && <p className="krishi-ai-error" role="status">{error}</p>}
        <form className="krishi-ai-compose" onSubmit={(event) => void sendQuestion(event)}>
          <button
            type="button"
            className={`krishi-ai-mic ${listening ? "listening" : ""}`}
            onClick={toggleListening}
            aria-label={listening ? strings.stopListening : strings.mic}
            aria-pressed={listening}
          >{listening ? "■" : "🎙"}</button>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={listening ? strings.listening : strings.placeholder}
            aria-label={strings.placeholder}
            disabled={loading}
          />
          <button type="submit" className="krishi-ai-send" disabled={!input.trim() || loading}>{strings.send}</button>
        </form>
      </section>
    </div>}
  </>;
}
