import { useCallback, useEffect, useRef, useState } from 'react';
import { useThemeSettings } from '../../context/ThemeContext';
import { classifyStaticHandPose, formatQueueDemo } from '../../utils/gestureClassifier';
import {
  createFaceMeshDetector,
  createHandsDetector,
  drawHandLandmarks,
  drawLipLandmarksAndMetrics,
} from '../../utils/mediapipeLoader';
import { isSpeechSupported, speakText, stopSpeaking } from '../../utils/speech';

const STABLE_FRAME_THRESHOLD = 6;
const SAME_SIGN_COOLDOWN_MS = 1800;

export function LiveTranslationSection({ onRecordDetection }) {
  const { autoSpeak } = useThemeSettings();
  const [mode, setMode] = useState('hands'); // 'hands' | 'lips'
  const [cameraState, setCameraState] = useState('idle'); // 'idle' | 'starting' | 'active' | 'error'
  const [errorMessage, setErrorMessage] = useState('');

  // Hand mode state
  const [handDetected, setHandDetected] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const [queue, setQueue] = useState([]);
  const [speechNotice, setSpeechNotice] = useState('');

  // Lip demo state
  const [faceDetected, setFaceDetected] = useState(false);
  const [lipMetrics, setLipMetrics] = useState(null);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const detectorRef = useRef(null);
  const activeModeRef = useRef('hands');
  const autoSpeakRef = useRef(autoSpeak);
  const stabilityRef = useRef({
    candidate: null,
    count: 0,
    lastQueuedSign: null,
    lastQueuedAt: 0,
  });

  useEffect(() => {
    autoSpeakRef.current = autoSpeak;
  }, [autoSpeak]);

  const stopCamera = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (detectorRef.current && typeof detectorRef.current.close === 'function') {
      try {
        detectorRef.current.close();
      } catch {
        // Ignore close errors
      }
    }
    detectorRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }

    stabilityRef.current = {
      candidate: null,
      count: 0,
      lastQueuedSign: null,
      lastQueuedAt: 0,
    };
    setHandDetected(false);
    setFaceDetected(false);
    setPrediction(null);
    setLipMetrics(null);
    setCameraState('idle');
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      stopSpeaking();
    };
  }, [stopCamera]);

  const handleModeSwitch = (nextMode) => {
    if (nextMode === mode) return;
    stopCamera();
    setErrorMessage('');
    setMode(nextMode);
    activeModeRef.current = nextMode;
  };

  const handleHandResults = useCallback(
    (results) => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (!canvas || !video) return;

      const width = video.videoWidth || 640;
      const height = video.videoHeight || 480;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, width, height);

      const landmarks = results?.multiHandLandmarks?.[0];
      if (!landmarks) {
        setHandDetected(false);
        setPrediction(null);
        stabilityRef.current.candidate = null;
        stabilityRef.current.count = 0;
        return;
      }

      setHandDetected(true);
      drawHandLandmarks(ctx, landmarks, width, height);

      const classified = classifyStaticHandPose(landmarks);
      setPrediction(classified);

      const st = stabilityRef.current;
      if (classified.isKnown) {
        if (st.candidate === classified.sign) {
          st.count += 1;
        } else {
          st.candidate = classified.sign;
          st.count = 1;
        }

        if (st.count >= STABLE_FRAME_THRESHOLD) {
          const now = Date.now();
          const cooldownPassed = now - st.lastQueuedAt > SAME_SIGN_COOLDOWN_MS;
          const isDifferentSign = classified.sign !== st.lastQueuedSign;

          if (isDifferentSign || cooldownPassed) {
            st.lastQueuedSign = classified.sign;
            st.lastQueuedAt = now;
            st.count = 0;

            setQueue((prev) => [...prev, classified.sign]);
            onRecordDetection?.({
              id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
              sign: classified.sign,
              heuristicScore: classified.heuristicScore,
              timestamp: new Date().toLocaleTimeString(),
            });

            if (autoSpeakRef.current && isSpeechSupported()) {
              speakText(classified.sign);
            }
          }
        }
      } else {
        st.candidate = null;
        st.count = 0;
      }
    },
    [onRecordDetection]
  );

  const handleFaceResults = useCallback((results) => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);

    const faceLandmarks = results?.multiFaceLandmarks?.[0];
    if (!faceLandmarks) {
      setFaceDetected(false);
      setLipMetrics(null);
      return;
    }

    setFaceDetected(true);
    const metrics = drawLipLandmarksAndMetrics(ctx, faceLandmarks, width, height);
    setLipMetrics(metrics);
  }, []);

  const startCameraForMode = async (targetMode) => {
    stopCamera();
    setErrorMessage('');
    setSpeechNotice('');
    activeModeRef.current = targetMode;

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      setCameraState('error');
      setErrorMessage('Camera access is not supported in this browser context (HTTPS or localhost required).');
      return;
    }

    setCameraState('starting');

    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
    } catch (err) {
      setCameraState('error');
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setErrorMessage('Camera permission was denied. Allow webcam access in your browser settings to run this demo.');
      } else if (err?.name === 'NotFoundError') {
        setErrorMessage('No webcam device was found on this computer.');
      } else {
        setErrorMessage(err?.message || 'Unable to start camera stream.');
      }
      return;
    }

    try {
      const detector =
        targetMode === 'hands'
          ? await createHandsDetector(handleHandResults)
          : await createFaceMeshDetector(handleFaceResults);

      streamRef.current = stream;
      detectorRef.current = detector;

      const video = videoRef.current;
      if (!video) {
        stopCamera();
        return;
      }
      video.srcObject = stream;
      await video.play();

      setCameraState('active');

      let processing = false;
      const tick = async () => {
        if (!streamRef.current || !detectorRef.current || !videoRef.current) {
          return;
        }
        if (!processing && videoRef.current.readyState >= 2) {
          processing = true;
          try {
            await detectorRef.current.send({ image: videoRef.current });
          } catch {
            // Keep loop resilient across transient frame errors
          } finally {
            processing = false;
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      stream.getTracks().forEach((track) => track.stop());
      setCameraState('error');
      setErrorMessage(
        err?.message ||
          'Failed to load MediaPipe model files from CDN. Check internet access and try again.'
      );
    }
  };

  const handleSpeakQueue = () => {
    setSpeechNotice('');
    if (!isSpeechSupported()) {
      setSpeechNotice('Browser Speech Synthesis is not supported in this browser.');
      return;
    }
    if (queue.length === 0) {
      setSpeechNotice('Add at least one sign to the queue before speaking.');
      return;
    }
    speakText(queue.join(', '));
  };

  const handleResetQueue = () => {
    setQueue([]);
    stopSpeaking();
    setSpeechNotice('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="tabs-row" role="tablist" aria-label="Live translation mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'hands'}
          className="tab-btn"
          onClick={() => handleModeSwitch('hands')}
        >
          Hand Gestures (Static Rules)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'lips'}
          className="tab-btn"
          onClick={() => handleModeSwitch('lips')}
        >
          Lip Tracking Demo
        </button>
      </div>

      {mode === 'hands' ? (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <section className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <div>
                <h2 className="card-title" style={{ margin: 0 }}>
                  Webcam Hand Pose Demo
                </h2>
                <span className="badge badge-amber" style={{ marginTop: 6 }}>
                  Approximate Experimental Classifier
                </span>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                {cameraState !== 'active' ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => startCameraForMode('hands')}
                    disabled={cameraState === 'starting'}
                  >
                    {cameraState === 'starting' ? 'Starting Camera...' : 'Enable Camera'}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={stopCamera}
                  >
                    Stop Camera
                  </button>
                )}
              </div>
            </div>

            {errorMessage && (
              <div className="notice-box notice-error" role="alert" style={{ marginBottom: 12 }}>
                {errorMessage}
              </div>
            )}

            <div className="camera-stage">
              <video ref={videoRef} playsInline muted aria-label="Webcam preview" />
              <canvas ref={canvasRef} aria-hidden="true" />
              {cameraState !== 'active' && (
                <div className="camera-placeholder">
                  <p style={{ margin: '0 0 6px', fontWeight: 600 }}>
                    Camera is currently off
                  </p>
                  <p style={{ margin: 0, fontSize: '0.88rem' }}>
                    Click <strong>Enable Camera</strong> to request permission and load MediaPipe Hands.
                  </p>
                </div>
              )}
            </div>

            <div className="notice-box" style={{ marginTop: 14 }}>
              {cameraState !== 'active' ? (
                <span>Status: Camera idle.</span>
              ) : !handDetected ? (
                <span>
                  <strong>No hand detected</strong> — center one hand clearly in front of your webcam.
                </span>
              ) : prediction?.isKnown ? (
                <div>
                  <div>
                    <strong>Experimental Prediction:</strong> {prediction.sign}{' '}
                    <span className="badge badge-teal">
                      Heuristic Score: {prediction.heuristicScore.toFixed(2)}
                    </span>
                  </div>
                  <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.86rem' }}>
                    {prediction.description} (Heuristic score reflects rule closeness, not a calibrated AI probability.)
                  </p>
                </div>
              ) : (
                <div>
                  <strong>Unknown pose</strong>
                  <p className="muted" style={{ margin: '4px 0 0', fontSize: '0.86rem' }}>
                    {prediction?.description || 'Pose did not match any supported static rule.'}
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h2 className="card-title" style={{ margin: 0 }}>
                Recognized Sign Queue
              </h2>
              <span className="badge">
                Auto-Speech: {autoSpeak ? 'ON' : 'OFF'}
              </span>
            </div>
            <p className="muted" style={{ fontSize: '0.88rem', marginTop: 6 }}>
              Hold a supported pose steady for ~6 frames to append it. A cooldown prevents rapid duplicates.
            </p>

            <div className="queue-chips" aria-live="polite" aria-label="Queued recognized signs">
              {queue.length === 0 ? (
                <span className="muted" style={{ fontSize: '0.88rem' }}>
                  Queue is empty.
                </span>
              ) : (
                queue.map((item, idx) => (
                  <span key={`${item}-${idx}`} className="queue-token">
                    {item}
                  </span>
                ))
              )}
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={handleSpeakQueue}>
                Speak
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetQueue}>
                Reset Queue
              </button>
            </div>

            {speechNotice && (
              <div className="notice-box notice-warning" role="status" style={{ marginTop: 12 }}>
                {speechNotice}
              </div>
            )}

            <div className="notice-box" style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <strong>Joined Queue Preview</strong>
                <span className="badge badge-indigo">Rule-Based Demo — Not AI Translation</span>
              </div>
              <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                {queue.length > 0
                  ? formatQueueDemo(queue)
                  : 'Queued letters and words will appear joined here using simple formatting rules.'}
              </p>
            </div>

            <p className="muted" style={{ marginTop: 14, marginBottom: 0, fontSize: '0.84rem' }}>
              Limit reminder: Motion-based letters (J, Z), facial expressions, and full ASL grammar
              are not recognized.
            </p>
          </section>
        </div>
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <section className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <div>
                <h2 className="card-title" style={{ margin: 0 }}>
                  Lip Geometry &amp; Viseme Demo
                </h2>
                <span className="badge badge-amber" style={{ marginTop: 6 }}>
                  Experimental — Not Full Lip-Reading
                </span>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                {cameraState !== 'active' ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => startCameraForMode('lips')}
                    disabled={cameraState === 'starting'}
                  >
                    {cameraState === 'starting' ? 'Starting Camera...' : 'Start Lip Tracking Demo'}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={stopCamera}
                  >
                    Stop Camera
                  </button>
                )}
              </div>
            </div>

            {errorMessage && (
              <div className="notice-box notice-error" role="alert" style={{ marginBottom: 12 }}>
                {errorMessage}
              </div>
            )}

            <div className="camera-stage">
              <video ref={videoRef} playsInline muted aria-label="Lip tracking webcam preview" />
              <canvas ref={canvasRef} aria-hidden="true" />
              {cameraState !== 'active' && (
                <div className="camera-placeholder">
                  <p style={{ margin: '0 0 6px', fontWeight: 600 }}>
                    Lip tracking demo is off
                  </p>
                  <p style={{ margin: 0, fontSize: '0.88rem' }}>
                    Click <strong>Start Lip Tracking Demo</strong> to request camera permission and load MediaPipe Face Mesh.
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className="card">
            <h2 className="card-title">Live Mouth Geometry Readout</h2>
            <p className="muted" style={{ fontSize: '0.88rem' }}>
              Measures normalized lip opening and width from MediaPipe Face Mesh. This does{' '}
              <strong>not</strong> perform full speech recognition or word-level lip reading.
            </p>

            {cameraState !== 'active' ? (
              <div className="notice-box">Start the lip tracking demo to view live measurements.</div>
            ) : !faceDetected ? (
              <div className="notice-box notice-warning">
                No face detected in frame. Face the webcam in even lighting.
              </div>
            ) : (
              <div className="notice-box notice-success">
                <p style={{ margin: '0 0 6px' }}>
                  <strong>Observed Viseme Shape:</strong> {lipMetrics?.visemeHint}
                </p>
                <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                  Normalized Mouth Open Ratio: {lipMetrics?.mouthOpenRatio} | Normalized Width:{' '}
                  {lipMetrics?.mouthWidthRatio}
                </p>
              </div>
            )}

            <div className="notice-box" style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <strong>Sample Viseme-to-Word Examples</strong>
                <span className="badge badge-amber">Simulated Reference Only</span>
              </div>
              <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
                These sample labels illustrate how viseme shapes relate to mouth articulation;
                VisiGesture does <strong>not</strong> decode spoken words from video:
              </p>
              <ul className="muted" style={{ margin: '8px 0 0', paddingLeft: 18, fontSize: '0.86rem' }}>
                <li>Closed lips (M/B/P) &rarr; example words: &ldquo;Mom&rdquo;, &ldquo;Bye&rdquo;</li>
                <li>Rounded opening (O/OH) &rarr; example words: &ldquo;Hello&rdquo;, &ldquo;No&rdquo;</li>
                <li>Wide open vowel (AA/AH) &rarr; example words: &ldquo;Water&rdquo;, &ldquo;Stop&rdquo;</li>
              </ul>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
