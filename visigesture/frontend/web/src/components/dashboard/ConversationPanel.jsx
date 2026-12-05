import { useEffect, useRef, useState } from 'react';
import { fetchTranslationStatus, translateGloss } from '../../api';
import { isSpeechSupported, speakText } from '../../utils/speech';
import {
  createListener,
  describeSttError,
  isBrowserServiceError,
  isBrowserSttAvailable,
  isWhisperSttAvailable,
} from '../../utils/speechToText';

const CONTEXT_TURNS = 4;

/**
 * Two-way conversation: the signer's recognized gloss queue is turned into English
 * (Claude on the backend when configured, otherwise the rule-based formatter) and spoken
 * aloud; the hearing person's reply is captured with speech-to-text and shown as large
 * captions for the Deaf user. Recent turns are sent as context for short replies.
 */
export function ConversationPanel({ queue, onClearQueue, autoSpeak }) {
  const [turns, setTurns] = useState([]);
  const [translating, setTranslating] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [notice, setNotice] = useState('');
  const [llmEnabled, setLlmEnabled] = useState(null);
  const [sttEngine, setSttEngine] = useState(() => (isBrowserSttAvailable() ? 'browser' : 'whisper'));
  const [sttStatus, setSttStatus] = useState('idle');
  const recognizerRef = useRef(null);
  const logEndRef = useRef(null);

  useEffect(() => {
    fetchTranslationStatus()
      .then((s) => setLlmEnabled(Boolean(s.llmEnabled)))
      .catch(() => setLlmEnabled(false));
    return () => recognizerRef.current?.stop();
  }, []);

  useEffect(() => {
    logEndRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [turns, interim]);

  const addTurn = (turn) =>
    setTurns((prev) => [...prev, { id: `${Date.now()}-${prev.length}`, ...turn }]);

  const contextFromTurns = () =>
    turns
      .slice(-CONTEXT_TURNS)
      .map((t) => `${t.speaker === 'signer' ? 'Signer' : 'Hearing person'}: ${t.text}`);

  const handleTranslate = async () => {
    setNotice('');
    if (queue.length === 0) {
      setNotice('Sign something first: the recognized queue is empty.');
      return;
    }
    setTranslating(true);
    try {
      const result = await translateGloss(queue, contextFromTurns());
      addTurn({ speaker: 'signer', text: result.text, gloss: queue.join(' '), engine: result.engine, note: result.note });
      if (autoSpeak && isSpeechSupported()) speakText(result.text);
      onClearQueue();
    } catch (err) {
      setNotice(err?.message || 'Translation failed.');
    } finally {
      setTranslating(false);
    }
  };

  const startListening = async (engine) => {
    let switchToWhisper = false;
    const listener = createListener(engine, {
      onInterim: setInterim,
      onFinal: (text) => {
        setInterim('');
        addTurn({ speaker: 'hearing', text, engine: engine === 'whisper' ? 'whisper (local)' : 'speech-to-text' });
      },
      onStatus: (s) => setSttStatus(s),
      onError: (code) => {
        if (engine === 'browser' && isBrowserServiceError(code) && isWhisperSttAvailable()) {
          switchToWhisper = true;
          setSttEngine('whisper');
          setNotice('Browser speech service is unavailable here, so switched to offline Whisper. Press Listen again, speak, then press Stop.');
          return;
        }
        setNotice(describeSttError(code));
      },
      onEnd: () => {
        setListening(false);
        setInterim('');
        if (switchToWhisper) setSttStatus('idle');
      },
    });
    if (!listener) {
      setNotice('This browser has no microphone recording support.');
      return;
    }
    recognizerRef.current = listener;
    setListening(true);
    try {
      await listener.start();
    } catch (err) {
      setListening(false);
      setInterim('');
      setNotice(describeSttError(err?.name || err?.message || 'start-failed'));
    }
  };

  const handleListen = () => {
    setNotice('');
    if (listening) {
      recognizerRef.current?.stop();
      return;
    }
    startListening(sttEngine);
  };

  const statusText = sttStatus.startsWith('loading-model')
    ? `Downloading Whisper model… ${sttStatus.split(':')[1] || 0}%`
    : sttStatus === 'transcribing'
      ? 'Transcribing locally…'
      : sttStatus === 'recording'
        ? 'Recording… press Stop when finished.'
        : '';

  const lastHearing = [...turns].reverse().find((t) => t.speaker === 'hearing');

  return (
    <section className="card" aria-label="Two-way conversation">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <h2 className="card-title" style={{ margin: 0 }}>Two-Way Conversation</h2>
        <span className={`badge ${llmEnabled ? 'badge-teal' : 'badge-amber'}`}>
          {llmEnabled === null
            ? 'Checking translator...'
            : llmEnabled
              ? 'Grammar-aware LLM translation'
              : 'Rule-based translation (no LLM key)'}
        </span>
      </div>

      <div className="caption-board" aria-live="polite" aria-label="Captions of the hearing person">
        {interim ? (
          <span className="muted">{interim}…</span>
        ) : lastHearing ? (
          lastHearing.text
        ) : (
          <span className="muted">Captions of the hearing person appear here.</span>
        )}
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
        <button type="button" className="btn btn-primary btn-sm" onClick={handleTranslate} disabled={translating}>
          {translating ? 'Translating…' : `Translate & Send Signs (${queue.length})`}
        </button>
        <button
          type="button"
          className={`btn btn-sm ${listening ? 'btn-danger' : 'btn-secondary'}`}
          onClick={handleListen}
          disabled={sttStatus === 'transcribing'}
          aria-pressed={listening}
        >
          {listening ? 'Stop Listening' : 'Listen to Reply (Speech-to-Text)'}
        </button>
        <label className="muted" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem' }}>
          Engine
          <select
            value={sttEngine}
            onChange={(e) => setSttEngine(e.target.value)}
            disabled={listening}
            aria-label="Speech-to-text engine"
          >
            <option value="browser" disabled={!isBrowserSttAvailable()}>Browser (online)</option>
            <option value="whisper" disabled={!isWhisperSttAvailable()}>Whisper (offline, local)</option>
          </select>
        </label>
        {statusText && <span className="badge badge-teal">{statusText}</span>}
        {turns.length > 0 && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setTurns([])}>
            Clear Conversation
          </button>
        )}
      </div>

      {notice && (
        <div className="notice-box notice-warning" role="status" style={{ marginTop: 12 }}>
          {notice}
        </div>
      )}

      <ol className="conversation-log" aria-label="Conversation history">
        {turns.map((turn) => (
          <li key={turn.id} className={`turn turn-${turn.speaker}`}>
            <div className="turn-meta">
              <strong>{turn.speaker === 'signer' ? 'Signer' : 'Hearing person'}</strong>
              <span className="badge">{turn.engine}</span>
            </div>
            <div>{turn.text}</div>
            {turn.gloss && <div className="muted turn-gloss">Gloss: {turn.gloss}</div>}
            {turn.speaker === 'signer' && isSpeechSupported() && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => speakText(turn.text)}>
                Speak
              </button>
            )}
          </li>
        ))}
        <li ref={logEndRef} aria-hidden="true" />
      </ol>

      <p className="muted" style={{ margin: '10px 0 0', fontSize: '0.8rem' }}>
        Sign recognition stays in your browser; only the recognized gloss labels (and the last few
        text turns, for context) are sent to the backend. The Browser speech engine processes audio
        online (Chrome/Edge); the Whisper engine runs fully in your browser after a one-time model download.
      </p>
    </section>
  );
}
