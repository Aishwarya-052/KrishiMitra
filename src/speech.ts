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

export function createSpeechPlayer(
  language: string,
  onSpeakingChange: (speaking: boolean, messageId: number | null) => void,
  onError: () => void,
) {
  let generation = 0;
  let audio: HTMLAudioElement | null = null;
  let audioUrl: string | null = null;
  let activeUtterance: SpeechSynthesisUtterance | null = null;

  function releaseAudio() {
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audio = null;
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      audioUrl = null;
    }
  }

  return {
    async play(text: string, messageId: number) {
      this.stop();
      const currentGeneration = generation;
      onSpeakingChange(true, messageId);

      try {
        const response = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, lang: language.slice(0, 2) }),
        });
        if (!response.ok) throw new Error("TTS service unavailable.");
        const blob = await response.blob();
        if (!blob.type.startsWith("audio/")) throw new Error("TTS service returned invalid audio.");
        if (currentGeneration !== generation) return;

        audioUrl = URL.createObjectURL(blob);
        audio = new Audio(audioUrl);
        await new Promise<void>((resolve, reject) => {
          if (!audio) {
            reject(new Error("Audio playback is unavailable."));
            return;
          }
          audio.onended = () => resolve();
          audio.onerror = () => reject(new Error("Audio playback failed."));
          audio.play().catch(reject);
        });
        if (currentGeneration === generation) releaseAudio();
      } catch {
        if (currentGeneration !== generation) return;
        releaseAudio();
        if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
          onError();
        } else {
          try {
            const voices = window.speechSynthesis.getVoices();
            const languageCode = language.toLowerCase().split("-")[0];
            const voice = voices.find((candidate) => {
              const candidateLanguage = candidate.lang.toLowerCase();
              return candidateLanguage === language.toLowerCase() || candidateLanguage === languageCode;
            });
            if (!voice) {
              onError();
              return;
            }
            await new Promise<void>((resolve, reject) => {
              const utterance = new SpeechSynthesisUtterance(text);
              utterance.lang = language;
              utterance.onend = () => resolve();
              utterance.onerror = (event) => {
                if (event.error === "canceled" || event.error === "interrupted") resolve();
                else reject(new Error(`Browser speech failed: ${event.error}`));
              };
              utterance.voice = voice;
              activeUtterance = utterance;
              window.speechSynthesis.speak(utterance);
            });
          } catch (error) {
            console.error("Could not play browser speech synthesis fallback.", error);
            onError();
          } finally {
            activeUtterance = null;
          }
        }
      } finally {
        if (currentGeneration === generation) onSpeakingChange(false, null);
      }
    },
    stop() {
      generation += 1;
      releaseAudio();
      if (activeUtterance && "speechSynthesis" in window) window.speechSynthesis.cancel();
      activeUtterance = null;
      onSpeakingChange(false, null);
    },
  };
}
