import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createSpeechQueue } from "./speech";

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

const copy = {
  title: "ಕೃಷಿಮಿತ್ರ AI",
  subtitle: "ಕೃಷಿ ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ",
  fab: "ಕೃಷಿಮಿತ್ರ AI ಕೇಳಿ",
  welcome: "ನಮಸ್ಕಾರ! ನಿಮ್ಮ ಬೆಳೆ, ಹವಾಮಾನ ಅಥವಾ ಕೃಷಿ ಕುರಿತು ಏನು ತಿಳಿಯಬೇಕು?",
  placeholder: "ನಿಮ್ಮ ಕೃಷಿ ಪ್ರಶ್ನೆಯನ್ನು ಬರೆಯಿರಿ…",
  listening: "ನಿಮ್ಮ ಮಾತು ಕೇಳುತ್ತಿದ್ದೇನೆ…",
  fallback: "ಕನ್ನಡ ಧ್ವನಿ ಗುರುತಿಸಲಾಗಲಿಲ್ಲ. ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಕೇಳಿ.",
  mic: "ಮಾತನಾಡಲು ಪ್ರಾರಂಭಿಸಿ",
  stopListening: "ಮಾತು ನಿಲ್ಲಿಸಿ",
  send: "ಕಳುಹಿಸಿ",
  close: "ಸಹಾಯಕವನ್ನು ಮುಚ್ಚಿ",
  stopSpeaking: "ಧ್ವನಿ ನಿಲ್ಲಿಸಿ",
  typing: "ಉತ್ತರ ಬರೆಯುತ್ತಿದೆ…",
  speechUnavailable: "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ.",
  speechError: "ಧ್ವನಿ ಪ್ಲೇ ಆಗಲಿಲ್ಲ. ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನ ಆಡಿಯೊ ಸೆಟ್ಟಿಂಗ್ ಪರಿಶೀಲಿಸಿ.",
  assistantError: "ಈಗ ಉತ್ತರ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
  missingKey: "AI ಸೇವೆ ಸಿದ್ಧವಾಗಿಲ್ಲ. ನಿರ್ವಾಹಕರು GEMINI_API_KEY ಹೊಂದಿಸಬೇಕು.",
};

export default function KrishiAssistant({ language }: { language: Language }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState("");
  const panelRef = useRef<HTMLElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<Recognition | null>(null);
  const fallbackAttempted = useRef(false);
  const userStoppedListening = useRef(false);
  const messageId = useRef(0);
  const speechQueueRef = useRef<ReturnType<typeof createSpeechQueue> | null>(null);

  useEffect(() => {
    if (open) panelRef.current?.focus();
  }, [open]);

  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => () => {
    recognitionRef.current?.abort();
    speechQueueRef.current?.stop();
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
    userStoppedListening.current = true;
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    setListening(false);
    speechQueueRef.current?.stop();
    setOpen(false);
    fabRef.current?.focus();
  }

  function keepFocusInDialog(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab" || !panelRef.current) return;
    const focusable = panelRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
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

  function startListening(locale: "kn-IN" | "en-IN") {
    const SpeechRecognition = (window as RecognitionWindow).SpeechRecognition
      ?? (window as RecognitionWindow).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError(copy.speechUnavailable);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = locale;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognitionRef.current = recognition;
    let transcript = "";
    recognition.onresult = (event) => {
      transcript = Array.from(event.results).map((result) => result[0].transcript).join(" ");
      setInput(transcript);
    };
    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "audio-capture") {
        userStoppedListening.current = true;
        setError("ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನೀಡಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.");
      } else if (event.error !== "no-speech" && event.error !== "aborted") {
        setError(copy.speechUnavailable);
      }
    };
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return;
      recognitionRef.current = null;
      if (!userStoppedListening.current && locale === "kn-IN" && !transcript.trim() && !fallbackAttempted.current) {
        fallbackAttempted.current = true;
        startListening("en-IN");
        return;
      }
      if (locale === "en-IN" && fallbackAttempted.current && !transcript.trim()) setError(copy.fallback);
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
      setError(copy.speechUnavailable);
    }
  }

  function toggleListening() {
    if (listening) {
      userStoppedListening.current = true;
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    userStoppedListening.current = false;
    fallbackAttempted.current = false;
    startListening("kn-IN");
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
    const nextMessages = [...messages, userMessage, reply];
    setMessages(nextMessages);
    setLoading(true);
    const historyMessages = [...messages, userMessage].slice(-15);
    while (historyMessages[0]?.role === "assistant") historyMessages.shift();
    const history = historyMessages.map(({ role, text }) => ({ role, text }));
    const speechQueue = createSpeechQueue("kn-IN", setSpeaking, () => setError(copy.speechError));
    speechQueueRef.current?.stop();
    speechQueueRef.current = speechQueue;

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null) as { error?: string } | null;
        setError(payload?.error === "missing_credentials" ? copy.missingKey : copy.assistantError);
        setMessages((current) => current.filter((message) => message.id !== reply.id));
        speechQueue.stop();
        return;
      }
      if (!response.body) throw new Error("The assistant returned no response stream.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let completeReply = "";
      let sentenceBuffer = "";

      function enqueueCompleteSentences(force = false) {
        const boundary = /[.!?।॥](?=\s|$)/g;
        let consumed = 0;
        for (const match of sentenceBuffer.matchAll(boundary)) {
          const end = match.index + match[0].length;
          speechQueue.enqueue(sentenceBuffer.slice(consumed, end));
          consumed = end;
        }
        if (consumed) sentenceBuffer = sentenceBuffer.slice(consumed);
        if (force && sentenceBuffer.trim()) {
          speechQueue.enqueue(sentenceBuffer);
          sentenceBuffer = "";
        }
      }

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
            setError(copy.assistantError);
            continue;
          }
          if (typeof data.text !== "string") continue;
          completeReply += data.text;
          sentenceBuffer += data.text;
          setMessages((current) => current.map((message) =>
            message.id === reply.id ? { ...message, text: completeReply } : message,
          ));
          enqueueCompleteSentences();
        }
        if (done) break;
      }
      enqueueCompleteSentences(true);
      speechQueue.finish();
      if (!completeReply.trim()) {
        setError(copy.assistantError);
        setMessages((current) => current.filter((message) => message.id !== reply.id));
        speechQueue.stop();
      }
    } catch (caught) {
      console.error("Could not receive KrishiMitra AI response.", caught);
      setError(copy.assistantError);
      setMessages((current) => current.filter((message) => message.id !== reply.id));
      speechQueue.stop();
    } finally {
      setLoading(false);
    }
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
      <span aria-hidden="true">✳</span>{copy.fab}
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
          <div><h2 id="krishi-ai-title">{copy.title}</h2><p>{copy.subtitle}</p></div>
          <button type="button" className="krishi-ai-close" onClick={closeAssistant} aria-label={copy.close}>×</button>
        </header>
        <div className="krishi-ai-messages" ref={transcriptRef} aria-live="polite" aria-relevant="additions text">
          <article className="krishi-ai-message assistant"><p>{copy.welcome}</p></article>
          {messages.map((message) => <article className={`krishi-ai-message ${message.role}`} key={message.id}>
            {message.text ? <p>{message.text}</p> : <p className="krishi-ai-thinking">{copy.typing}</p>}
          </article>)}
          {loading && messages[messages.length - 1]?.text && <span className="krishi-ai-cursor" aria-hidden="true" />}
        </div>
        {error && <p className="krishi-ai-error" role="status">{error}</p>}
        <form className="krishi-ai-compose" onSubmit={(event) => void sendQuestion(event)}>
          <button
            type="button"
            className={`krishi-ai-mic ${listening ? "listening" : ""}`}
            onClick={toggleListening}
            aria-label={listening ? copy.stopListening : copy.mic}
            aria-pressed={listening}
          >{listening ? "■" : "🎙"}</button>
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={listening ? copy.listening : copy.placeholder}
            aria-label={copy.placeholder}
            disabled={loading}
          />
          <button type="submit" className="krishi-ai-send" disabled={!input.trim() || loading}>{copy.send}</button>
        </form>
        {speaking && <button type="button" className="krishi-ai-stop" onClick={() => speechQueueRef.current?.stop()}>{copy.stopSpeaking}</button>}
        {language !== "kn" && <span className="krishi-ai-language-note" lang="kn">ಉತ್ತರ ಕನ್ನಡದಲ್ಲಿರುತ್ತದೆ</span>}
      </section>
    </div>}
  </>;
}
