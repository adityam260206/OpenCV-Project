import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MIN_SAMPLES_PER_LABEL,
  countByLabel,
  datasetProblem,
  deleteCustomModel,
  loadDataset,
  loadModelMeta,
  saveDataset,
  trainModel,
} from '../../utils/customModel';
import { landmarksToFeatures, resampleSequence, SEQUENCE_LENGTH } from '../../utils/landmarkFeatures';
import { createHandsDetector, drawHandLandmarks } from '../../utils/mediapipeLoader';
import { ALL_SIGNS } from '../../utils/signCatalog';

const STATIC_BATCH = 20;
const STATIC_INTERVAL_MS = 120;
const CLIP_DURATION_MS = 1800;
const LABEL_PATTERN = /^[A-Z][A-Z ]{0,39}$/;

/**
 * Model Lab: record your own landmark samples and train a classifier in the browser.
 * - Static (MLP): one 63-feature landmark vector per sample, for handshapes such as E, M, N, T.
 * - Dynamic (LSTM): 30-frame landmark sequences, for motion signs (add a NONE class of idle
 *   movement so the model can say "no sign").
 * Samples and models stay in this browser (IndexedDB); nothing is uploaded.
 */
export function ModelLabSection() {
  const [kind, setKind] = useState('static');
  const [label, setLabel] = useState('E');
  const [samples, setSamples] = useState([]);
  const [meta, setMeta] = useState(null);
  const [camState, setCamState] = useState('idle');
  const [recording, setRecording] = useState(null); // { remaining } | { clip: true }
  const [handVisible, setHandVisible] = useState(false);
  const [training, setTraining] = useState(null); // { epoch, total, acc }
  const [message, setMessage] = useState(null);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const detectorRef = useRef(null);
  const rafRef = useRef(null);
  const latestHandRef = useRef(null);
  const timerRef = useRef(null);
  const kindRef = useRef(kind);

  useEffect(() => {
    kindRef.current = kind;
    let active = true;
    Promise.all([loadDataset(kind), loadModelMeta(kind)])
      .then(([data, m]) => {
        if (!active) return;
        setSamples(data);
        setMeta(m);
      })
      .catch((err) => active && setMessage({ kind: 'error', text: err.message }));
    return () => {
      active = false;
    };
  }, [kind]);

  const stopCamera = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    clearInterval(timerRef.current);
    try {
      detectorRef.current?.close?.();
    } catch {
      // ignore
    }
    detectorRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    latestHandRef.current = null;
    setRecording(null);
    setHandVisible(false);
    setCamState('idle');
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const onResults = useCallback((results) => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const w = video.videoWidth || 640;
    const h = video.videoHeight || 480;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    const hand = results?.multiHandLandmarks?.[0] || null;
    latestHandRef.current = hand;
    setHandVisible(Boolean(hand));
    if (hand) drawHandLandmarks(ctx, hand, w, h);
  }, []);

  async function startCamera() {
    setMessage(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage({ kind: 'error', text: 'Camera access is not supported in this browser context.' });
      return;
    }
    setCamState('starting');
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      const detector = await createHandsDetector(onResults, { maxNumHands: 1 });
      streamRef.current = stream;
      detectorRef.current = detector;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setCamState('active');
      let busy = false;
      const loop = async () => {
        if (!streamRef.current || !detectorRef.current) return;
        if (!busy && videoRef.current?.readyState >= 2) {
          busy = true;
          try {
            await detectorRef.current.send({ image: videoRef.current });
          } catch {
            // keep looping
          } finally {
            busy = false;
          }
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      stream?.getTracks().forEach((t) => t.stop());
      setCamState('idle');
      setMessage({ kind: 'error', text: err?.message || 'Could not start the camera.' });
    }
  }

  const persist = async (next) => {
    setSamples(next);
    await saveDataset(kindRef.current, next);
  };

  function validLabel() {
    const clean = label.trim().toUpperCase();
    if (!LABEL_PATTERN.test(clean)) {
      setMessage({ kind: 'error', text: 'Labels must be uppercase letters/spaces, e.g. E or THANK YOU.' });
      return null;
    }
    return clean;
  }

  function recordStaticBatch() {
    const clean = validLabel();
    if (!clean) return;
    setMessage(null);
    const captured = [];
    setRecording({ remaining: STATIC_BATCH });
    timerRef.current = setInterval(async () => {
      const features = landmarksToFeatures(latestHandRef.current);
      if (features) {
        captured.push({ label: clean, features });
        setRecording({ remaining: STATIC_BATCH - captured.length });
      }
      if (captured.length >= STATIC_BATCH) {
        clearInterval(timerRef.current);
        setRecording(null);
        await persist([...samples, ...captured]);
        setMessage({ kind: 'success', text: `Added ${captured.length} samples of "${clean}". Vary angle and distance between batches.` });
      }
    }, STATIC_INTERVAL_MS);
  }

  function recordClip() {
    const clean = validLabel();
    if (!clean) return;
    setMessage(null);
    const frames = [];
    setRecording({ clip: true });
    const started = Date.now();
    timerRef.current = setInterval(async () => {
      const features = landmarksToFeatures(latestHandRef.current);
      if (features) frames.push(features);
      if (Date.now() - started >= CLIP_DURATION_MS) {
        clearInterval(timerRef.current);
        setRecording(null);
        if (frames.length < 12) {
          setMessage({ kind: 'error', text: 'Hand was not visible for long enough. Try again.' });
          return;
        }
        await persist([...samples, { label: clean, features: resampleSequence(frames, SEQUENCE_LENGTH) }]);
        setMessage({ kind: 'success', text: `Added one ${SEQUENCE_LENGTH}-frame clip of "${clean}".` });
      }
    }, 60);
  }

  async function removeLabel(target) {
    await persist(samples.filter((s) => s.label !== target));
  }

  async function handleTrain() {
    setMessage(null);
    const epochs = kind === 'static' ? 40 : 60;
    setTraining({ epoch: 0, total: epochs, acc: null });
    try {
      const result = await trainModel(kind, samples, {
        epochs,
        onEpoch: (epoch, logs) => setTraining({ epoch: epoch + 1, total: epochs, acc: logs.acc ?? logs.accuracy }),
      });
      setMeta(result);
      setMessage({ kind: 'success', text: 'Model trained and saved in this browser. Enable it in Live Translation.' });
    } catch (err) {
      setMessage({ kind: 'error', text: err?.message || 'Training failed.' });
    } finally {
      setTraining(null);
    }
  }

  async function handleDeleteModel() {
    await deleteCustomModel(kind);
    setMeta(null);
    setMessage({ kind: 'success', text: 'Trained model deleted.' });
  }

  function handleExport() {
    const blob = new Blob([JSON.stringify({ kind, samples }, null, 0)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `visigesture-${kind}-dataset.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImport(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data.kind !== kind || !Array.isArray(data.samples)) {
        throw new Error(`This file is not a ${kind} dataset.`);
      }
      const valid = data.samples.filter((s) => LABEL_PATTERN.test(s?.label) && Array.isArray(s.features));
      await persist([...samples, ...valid]);
      setMessage({ kind: 'success', text: `Imported ${valid.length} samples.` });
    } catch (err) {
      setMessage({ kind: 'error', text: err.message || 'Import failed.' });
    }
  }

  const counts = countByLabel(samples);
  const problem = datasetProblem(samples);
  const busy = Boolean(recording) || Boolean(training);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="tabs-row" role="tablist" aria-label="Model type">
        {[
          ['static', 'Static Signs — Landmark MLP'],
          ['sequence', 'Motion Signs — LSTM'],
        ].map(([id, text]) => (
          <button
            key={id}
            type="button"
            role="tab"
            className="tab-btn"
            aria-selected={kind === id}
            disabled={busy}
            onClick={() => setKind(id)}
          >
            {text}
          </button>
        ))}
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
            <h2 className="card-title" style={{ margin: 0 }}>Record Samples</h2>
            {camState !== 'active' ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={startCamera} disabled={camState === 'starting'}>
                {camState === 'starting' ? 'Starting…' : 'Enable Camera'}
              </button>
            ) : (
              <button type="button" className="btn btn-danger btn-sm" onClick={stopCamera}>Stop Camera</button>
            )}
          </div>

          <div className="camera-stage">
            <video ref={videoRef} playsInline muted aria-label="Model Lab webcam preview" />
            <canvas ref={canvasRef} aria-hidden="true" />
            {camState !== 'active' && (
              <div className="camera-placeholder">
                <p style={{ margin: 0 }}>Camera is off. Landmarks are extracted locally; no video is saved.</p>
              </div>
            )}
          </div>

          <div className="form-grid" style={{ marginTop: 14 }}>
            <label>
              Sign label
              <input
                list="lab-labels"
                value={label}
                onChange={(e) => setLabel(e.target.value.toUpperCase())}
                placeholder={kind === 'static' ? 'E' : 'THANK YOU'}
              />
              <datalist id="lab-labels">
                {ALL_SIGNS.map((s) => (
                  <option key={s.id} value={s.name} />
                ))}
                <option value="NONE" />
              </datalist>
            </label>
            {kind === 'static' ? (
              <button type="button" className="btn btn-primary btn-sm" disabled={camState !== 'active' || busy} onClick={recordStaticBatch}>
                {recording ? `Capturing… ${recording.remaining} left` : `Capture ${STATIC_BATCH} samples`}
              </button>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" disabled={camState !== 'active' || busy} onClick={recordClip}>
                {recording ? 'Recording clip…' : `Record ${CLIP_DURATION_MS / 1000}s clip`}
              </button>
            )}
            <span className="muted" style={{ fontSize: '0.84rem' }}>
              {camState === 'active' ? (handVisible ? 'Hand visible ✓' : 'No hand in view') : ''}{' '}
              {kind === 'sequence' && 'Tip: record a few "NONE" clips of idle movement too.'}
            </span>
          </div>
        </section>

        <section className="card">
          <h2 className="card-title">Dataset &amp; Training</h2>
          <p className="muted" style={{ fontSize: '0.86rem', marginTop: 0 }}>
            {samples.length} samples · at least {MIN_SAMPLES_PER_LABEL} per sign and 2 signs needed.
            Stored only in this browser.
          </p>

          <div className="lab-sample-grid">
            {Object.keys(counts).length === 0 && <span className="muted">No samples yet.</span>}
            {Object.entries(counts).map(([name, n]) => (
              <span key={name} className={`badge ${n >= MIN_SAMPLES_PER_LABEL ? 'badge-teal' : 'badge-amber'}`}>
                {name}: {n}
                <button
                  type="button"
                  className="btn-link"
                  aria-label={`Delete samples for ${name}`}
                  onClick={() => removeLabel(name)}
                  disabled={busy}
                  style={{ marginLeft: 4, background: 'none', border: 0, color: 'inherit', cursor: 'pointer' }}
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleTrain} disabled={busy || Boolean(problem)}>
              {training ? `Training… epoch ${training.epoch}/${training.total}` : 'Train Model'}
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleExport} disabled={!samples.length}>
              Export Dataset
            </button>
            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
              Import Dataset
              <input type="file" accept="application/json" onChange={handleImport} hidden />
            </label>
          </div>
          {problem && <p className="muted" style={{ fontSize: '0.84rem' }}>{problem}</p>}

          {training && (
            <div style={{ marginTop: 12 }}>
              <div className="progress-bar" aria-hidden="true">
                <span style={{ width: `${(training.epoch / training.total) * 100}%` }} />
              </div>
              <p className="muted" style={{ fontSize: '0.84rem' }}>
                Training accuracy: {training.acc != null ? `${(training.acc * 100).toFixed(1)}%` : '—'}
              </p>
            </div>
          )}

          {meta && (
            <div className="notice-box" style={{ marginTop: 14 }}>
              <strong>Saved {kind === 'static' ? 'MLP' : 'LSTM'}:</strong> {meta.labels.join(', ')}
              <p style={{ margin: '6px 0 0' }}>
                Held-out accuracy: <strong>{(meta.validationAccuracy * 100).toFixed(1)}%</strong> on{' '}
                {meta.validationCount} of your own samples (trained {new Date(meta.trainedAt).toLocaleString()}).
              </p>
              <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.8rem' }}>
                This measures the model on your recordings only - not other signers, lighting or
                cameras. Treat it as a personal calibration, not a benchmark.
              </p>
              <button type="button" className="btn btn-danger btn-sm" style={{ marginTop: 8 }} onClick={handleDeleteModel} disabled={busy}>
                Delete Model
              </button>
            </div>
          )}

          {message && (
            <div className={`notice-box notice-${message.kind}`} role="status" style={{ marginTop: 12 }}>
              {message.text}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
