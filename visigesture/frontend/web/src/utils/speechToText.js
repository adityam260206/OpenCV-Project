/**
 * Speech-to-text with two engines behind one interface.
 *
 *   'browser' - Web Speech API (Chrome/Edge). Fast and streaming, but it relies on the browser
 *               vendor's online service and is missing or broken in Firefox, Brave and
 *               embedded browsers (typically failing with a "network" error).
 *   'whisper' - OpenAI Whisper (tiny.en) running locally in the browser via transformers.js.
 *               Works in any modern browser and offline after the first ~40 MB model download.
 *               Records until the user presses Stop, then transcribes.
 *
 * createListener() picks 'browser' when available and lets the caller fall back to 'whisper'
 * automatically when the browser engine reports a service error.
 */

const WHISPER_MODEL = 'Xenova/whisper-tiny.en';
const BROWSER_SERVICE_ERRORS = new Set(['network', 'service-not-allowed', 'language-not-supported', 'audio-capture']);

function getRecognitionCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

export function isBrowserSttAvailable() {
  return Boolean(getRecognitionCtor());
}

export function isWhisperSttAvailable() {
  return (
    typeof window !== 'undefined' &&
    typeof window.MediaRecorder === 'function' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof (window.AudioContext || window.webkitAudioContext) === 'function'
  );
}

/** True when the browser error means "this engine can't work here" (switch to Whisper). */
export function isBrowserServiceError(code) {
  return BROWSER_SERVICE_ERRORS.has(code);
}

// ---- Engine 1: Web Speech API ------------------------------------------------

function createBrowserListener({ lang, onInterim, onFinal, onError, onEnd }) {
  const Ctor = getRecognitionCtor();
  const recognizer = new Ctor();
  recognizer.lang = lang;
  recognizer.continuous = true; // keep listening across pauses until the user stops
  recognizer.interimResults = true;

  let wantListening = false;
  let fatal = false;

  recognizer.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      if (result.isFinal) {
        const text = result[0].transcript.trim();
        if (text) onFinal?.(text);
      } else {
        interim += result[0].transcript;
      }
    }
    onInterim?.(interim);
  };

  recognizer.onerror = (event) => {
    const code = event.error || 'unknown';
    // "no-speech" and "aborted" are routine; keep listening instead of failing.
    if (code === 'no-speech' || code === 'aborted') return;
    fatal = true;
    wantListening = false;
    onError?.(code);
  };

  recognizer.onend = () => {
    // Chrome ends sessions after silence or ~60 s; restart while the user still wants to listen.
    if (wantListening && !fatal) {
      try {
        recognizer.start();
        return;
      } catch {
        // fall through to end
      }
    }
    onEnd?.();
  };

  return {
    engine: 'browser',
    async start() {
      wantListening = true;
      fatal = false;
      recognizer.start();
    },
    stop() {
      wantListening = false;
      recognizer.stop();
    },
  };
}

// ---- Engine 2: local Whisper (transformers.js) -------------------------------

let whisperPromise = null;

function loadWhisper(onProgress) {
  whisperPromise ??= import('@huggingface/transformers').then(({ pipeline }) =>
    pipeline('automatic-speech-recognition', WHISPER_MODEL, {
      progress_callback: (p) => {
        if (p.status === 'progress' && typeof p.progress === 'number') {
          onProgress?.(Math.round(p.progress));
        }
      },
    })
  );
  whisperPromise.catch(() => {
    whisperPromise = null; // allow a retry after a failed download
  });
  return whisperPromise;
}

/** Decodes recorded audio and resamples it to the 16 kHz mono Float32Array Whisper expects. */
async function blobTo16kMono(blob) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
    const targetRate = 16000;
    const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * targetRate), targetRate);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    const rendered = await offline.startRendering();
    return rendered.getChannelData(0);
  } finally {
    ctx.close();
  }
}

function createWhisperListener({ onInterim, onFinal, onError, onEnd, onStatus }) {
  let stream = null;
  let recorder = null;
  let chunks = [];

  async function transcribe() {
    try {
      onStatus?.('transcribing');
      onInterim?.('Transcribing…');
      const blob = new Blob(chunks, { type: recorder?.mimeType || 'audio/webm' });
      const [asr, audio] = await Promise.all([
        loadWhisper((pct) => onStatus?.(`loading-model:${pct}`)),
        blobTo16kMono(blob),
      ]);
      if (audio.length < 16000 * 0.3) {
        onError?.('too-short');
        return;
      }
      const result = await asr(audio, { chunk_length_s: 30, stride_length_s: 5 });
      const text = (result?.text || '').trim();
      if (text) onFinal?.(text);
      else onError?.('no-speech');
    } catch (err) {
      onError?.(err?.message || 'whisper-failed');
    } finally {
      onInterim?.('');
      onStatus?.('idle');
      onEnd?.();
    }
  }

  return {
    engine: 'whisper',
    async start() {
      chunks = [];
      // Start downloading the model while the user speaks
      loadWhisper((pct) => onStatus?.(`loading-model:${pct}`)).catch(() => {});
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      recorder.onstop = () => {
        stream?.getTracks().forEach((t) => t.stop());
        stream = null;
        transcribe();
      };
      recorder.start();
      onStatus?.('recording');
      onInterim?.('Listening… press Stop when finished.');
    },
    stop() {
      if (recorder && recorder.state !== 'inactive') recorder.stop();
    },
  };
}

/**
 * Creates a listener for the requested engine ('browser' | 'whisper').
 * Callbacks: onInterim(text), onFinal(text), onError(code), onEnd(), onStatus(status).
 */
export function createListener(engine, options) {
  const opts = { lang: 'en-US', ...options };
  if (engine === 'browser' && isBrowserSttAvailable()) return createBrowserListener(opts);
  if (isWhisperSttAvailable()) return createWhisperListener(opts);
  return null;
}

/** Human-readable message for an error code from either engine. */
export function describeSttError(code) {
  switch (code) {
    case 'not-allowed':
    case 'NotAllowedError':
      return 'Microphone permission was denied. Allow microphone access for this site and try again.';
    case 'network':
      return 'The browser speech service is unreachable. Choose the Whisper (offline) engine instead.';
    case 'audio-capture':
    case 'NotFoundError':
      return 'No microphone was found.';
    case 'no-speech':
      return 'No speech was detected. Try speaking closer to the microphone.';
    case 'too-short':
      return 'The recording was too short. Hold the button a little longer.';
    default:
      return `Speech-to-text stopped (${code}).`;
  }
}
