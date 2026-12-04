export function isSpeechSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

export function speakText(text) {
  if (!isSpeechSupported() || !text || !text.trim()) {
    return false;
  }
  window.speechSynthesis.cancel();
  const utterance = new window.SpeechSynthesisUtterance(text);
  utterance.rate = 0.95;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking() {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

// ---- Speech-to-text (hearing person -> captions for the Deaf user) ----------

function getRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported() {
  return Boolean(getRecognitionCtor());
}

/**
 * Wraps the browser Web Speech API recognizer. Note: in Chromium-based browsers the audio is
 * processed by the browser vendor's online speech service, not locally.
 */
export function createSpeechRecognizer({ lang = 'en-US', onInterim, onFinal, onError, onEnd } = {}) {
  const Ctor = getRecognitionCtor();
  if (!Ctor) return null;
  const recognizer = new Ctor();
  recognizer.lang = lang;
  recognizer.continuous = false;
  recognizer.interimResults = true;
  recognizer.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      if (result.isFinal) {
        onFinal?.(result[0].transcript.trim());
      } else {
        interim += result[0].transcript;
      }
    }
    if (interim) onInterim?.(interim);
  };
  recognizer.onerror = (event) => onError?.(event.error || 'speech-error');
  recognizer.onend = () => onEnd?.();
  return {
    start: () => recognizer.start(),
    stop: () => recognizer.stop(),
  };
}
