export type SpeechHandlers = {
  onEnd?: () => void;
  onError?: (error: SpeechSynthesisErrorEvent) => void;
};

export function speakText(text: string, language: string, handlers: SpeechHandlers = {}) {
  if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
    return null;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  utterance.onend = handlers.onEnd ?? null;
  utterance.onerror = handlers.onError ?? null;
  window.speechSynthesis.speak(utterance);
  return utterance;
}

export function createSpeechQueue(language: string, onSpeakingChange: (speaking: boolean) => void, onError: () => void) {
  const pending: string[] = [];
  let active = false;
  let finished = false;

  function playNext() {
    const text = pending.shift();
    if (!text) {
      active = false;
      if (finished) onSpeakingChange(false);
      return;
    }

    active = true;
    onSpeakingChange(true);
    try {
      const utterance = speakText(text, language, {
        onEnd: playNext,
        onError: (event) => {
          if (event.error !== "canceled" && event.error !== "interrupted") onError();
          playNext();
        },
      });
      if (!utterance) {
        active = false;
        onSpeakingChange(false);
        onError();
      }
    } catch (error) {
      console.error("Could not start browser speech synthesis.", error);
      onError();
      playNext();
    }
  }

  return {
    enqueue(text: string) {
      const sentence = text.trim();
      if (!sentence) return;
      pending.push(sentence);
      if (!active) playNext();
    },
    finish() {
      finished = true;
      if (!active && pending.length === 0) onSpeakingChange(false);
    },
    stop() {
      pending.length = 0;
      finished = true;
      active = false;
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      onSpeakingChange(false);
    },
  };
}
