import { useCallback, useEffect, useRef, useState } from 'react';
import { createRecognitionEngine } from '../../utils/recognitionEngine';
import { createHandsDetector, drawHandLandmarks } from '../../utils/mediapipeLoader';
import { QUIZ_QUESTIONS, SUPPORTED_SIGNS, recognizerOf } from '../../utils/signCatalog';

const PRACTICE_STABLE_FRAMES = 6;

export function TutoringHubSection({
  initialTargetPose,
  practicedPoses,
  onAwardPracticePose,
  onSaveQuizScore,
}) {
  const [tab, setTab] = useState('practice'); // 'practice' | 'quiz'
  const [selectedTarget, setSelectedTarget] = useState(
    initialTargetPose || SUPPORTED_SIGNS[0].classifierTarget
  );

  // Practice webcam state
  const [camActive, setCamActive] = useState(false);
  const [camStarting, setCamStarting] = useState(false);
  const [camError, setCamError] = useState('');
  const [liveStatus, setLiveStatus] = useState('Webcam verification is off.');

  // Quiz state
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [checkedAnswer, setCheckedAnswer] = useState(false);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const detectorRef = useRef(null);
  const targetRef = useRef(selectedTarget);
  const practicedRef = useRef(practicedPoses);
  const stableMatchCountRef = useRef(0);
  const engineRef = useRef(createRecognitionEngine());
  const recognizerHintRef = useRef('');

  useEffect(() => {
    const sign = SUPPORTED_SIGNS.find((s) => s.classifierTarget === selectedTarget);
    const kind = sign ? recognizerOf(sign) : 'static';
    recognizerHintRef.current =
      kind === 'motion'
        ? ' Motion sign: trace the letter in the air.'
        : kind === 'two-hand'
          ? ' Two-hand sign: keep both hands in view.'
          : '';
    engineRef.current.reset();
  }, [selectedTarget]);

  useEffect(() => {
    if (initialTargetPose) {
      setSelectedTarget(initialTargetPose);
      setTab('practice');
    }
  }, [initialTargetPose]);

  useEffect(() => {
    targetRef.current = selectedTarget;
    stableMatchCountRef.current = 0;
  }, [selectedTarget]);

  useEffect(() => {
    practicedRef.current = practicedPoses;
  }, [practicedPoses]);

  const stopPracticeCamera = useCallback(() => {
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
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCamActive(false);
    setCamStarting(false);
    stableMatchCountRef.current = 0;
    setLiveStatus('Webcam verification is off.');
  }, []);

  useEffect(() => {
    return () => stopPracticeCamera();
  }, [stopPracticeCamera]);

  const handlePracticeResults = useCallback(
    (results) => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas) return;

      const w = video.videoWidth || 640;
      const h = video.videoHeight || 480;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);

      const hands = results?.multiHandLandmarks || [];
      if (hands.length === 0) {
        stableMatchCountRef.current = 0;
        engineRef.current.process([]);
        setLiveStatus('No hand detected — hold your hand in view.');
        return;
      }

      hands.forEach((lm) => drawHandLandmarks(ctx, lm, w, h));
      const { frame: classified, event } = engineRef.current.process(hands);
      const target = targetRef.current;

      // Motion signs (J, Z) arrive as a completed trajectory event, not per frame
      if (event && event.sign === target) {
        const alreadyCompleted = practicedRef.current.includes(target);
        if (!alreadyCompleted) onAwardPracticePose(target);
        setLiveStatus(
          alreadyCompleted
            ? `Matched motion "${target}" (already verified earlier).`
            : `Verified motion sign "${target}"! +25 Demo XP awarded.`
        );
        return;
      }

      if (classified.isKnown && classified.sign === target) {
        stableMatchCountRef.current += 1;
        if (stableMatchCountRef.current >= PRACTICE_STABLE_FRAMES) {
          const alreadyCompleted = practicedRef.current.includes(target);
          if (!alreadyCompleted) {
            onAwardPracticePose(target);
          }
          setLiveStatus(
            alreadyCompleted
              ? `Matched "${target}" (already verified earlier — Demo XP awarded once per pose).`
              : `Verified "${target}"! +25 Demo XP awarded.`
          );
        } else {
          setLiveStatus(
            `Seeing "${target}" (${stableMatchCountRef.current}/${PRACTICE_STABLE_FRAMES} steady frames)...`
          );
        }
      } else {
        stableMatchCountRef.current = 0;
        const hint = recognizerHintRef.current;
        setLiveStatus(
          classified.isKnown
            ? `Currently seeing "${classified.sign}" (target is "${target}").${hint}`
            : `Pose currently classified as Unknown.${hint}`
        );
      }
    },
    [onAwardPracticePose]
  );

  const startPracticeCamera = async () => {
    stopPracticeCamera();
    setCamError('');

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      setCamError('Webcam API is unavailable in this browser context.');
      return;
    }

    setCamStarting(true);
    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      const detector = await createHandsDetector(handlePracticeResults);
      streamRef.current = stream;
      detectorRef.current = detector;

      if (!videoRef.current) {
        stopPracticeCamera();
        return;
      }
      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      setCamStarting(false);
      setCamActive(true);
      setLiveStatus(`Ready — try forming "${targetRef.current}".`);

      let busy = false;
      const loop = async () => {
        if (!streamRef.current || !detectorRef.current || !videoRef.current) return;
        if (!busy && videoRef.current.readyState >= 2) {
          busy = true;
          try {
            await detectorRef.current.send({ image: videoRef.current });
          } catch {
            // Keep loop alive
          } finally {
            busy = false;
          }
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      stream?.getTracks().forEach((t) => t.stop());
      setCamStarting(false);
      setCamActive(false);
      setCamError(err?.message || 'Could not initialize webcam or MediaPipe Hands.');
    }
  };

  const selectedSignObj =
    SUPPORTED_SIGNS.find((s) => s.classifierTarget === selectedTarget) || SUPPORTED_SIGNS[0];

  const currentQuestion = QUIZ_QUESTIONS[questionIndex];

  const handleCheckAnswer = () => {
    if (selectedOption === null || checkedAnswer) return;
    setCheckedAnswer(true);
    if (selectedOption === currentQuestion.correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    if (questionIndex + 1 < QUIZ_QUESTIONS.length) {
      setQuestionIndex((prev) => prev + 1);
      setSelectedOption(null);
      setCheckedAnswer(false);
    } else {
      setQuizFinished(true);
      onSaveQuizScore(score, QUIZ_QUESTIONS.length);
    }
  };

  const handleRestartQuiz = () => {
    setQuestionIndex(0);
    setSelectedOption(null);
    setCheckedAnswer(false);
    setScore(0);
    setQuizFinished(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="tabs-row" role="tablist" aria-label="Tutoring hub modes">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'practice'}
          className="tab-btn"
          onClick={() => setTab('practice')}
        >
          Practice Poses
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'quiz'}
          className="tab-btn"
          onClick={() => {
            stopPracticeCamera();
            setTab('quiz');
          }}
        >
          Knowledge Quiz
        </button>
      </div>

      {tab === 'practice' ? (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <section className="card">
            <h2 className="card-title">Choose a Supported Pose</h2>
            <p className="muted" style={{ fontSize: '0.88rem' }}>
              Select one of the {SUPPORTED_SIGNS.length} supported signs (static poses, J/Z motion, two-hand HELP). Demo XP
              is awarded once per verified pose so holding a sign cannot repeat-farm points.
            </p>

            <div className="tabs-row" style={{ marginBottom: 16 }}>
              {SUPPORTED_SIGNS.map((item) => {
                const done = practicedPoses.includes(item.classifierTarget);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="tab-btn"
                    aria-pressed={selectedTarget === item.classifierTarget}
                    style={
                      selectedTarget === item.classifierTarget
                        ? { borderColor: 'var(--accent-teal)', color: 'var(--accent-teal)' }
                        : undefined
                    }
                    onClick={() => setSelectedTarget(item.classifierTarget)}
                  >
                    {item.name} {done ? '✓' : ''}
                  </button>
                );
              })}
            </div>

            <div className="notice-box">
              <strong style={{ fontSize: '1.05rem' }}>Target: {selectedSignObj.name}</strong>
              <p style={{ margin: '6px 0 6px' }}>{selectedSignObj.description}</p>
              <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
                Note: Webcam verification uses approximate single-frame rules, not a full ASL evaluator.
              </p>
            </div>
          </section>

          <section className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 8, flexWrap: 'wrap' }}>
              <h2 className="card-title" style={{ margin: 0 }}>
                Optional Webcam Check
              </h2>
              {!camActive ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={startPracticeCamera}
                  disabled={camStarting}
                >
                  {camStarting ? 'Starting...' : 'Verify with Webcam'}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={stopPracticeCamera}
                >
                  Stop Camera
                </button>
              )}
            </div>

            {camError && (
              <div className="notice-box notice-error" role="alert" style={{ marginBottom: 12 }}>
                {camError}
              </div>
            )}

            <div className="camera-stage">
              <video ref={videoRef} playsInline muted aria-label="Practice webcam feed" />
              <canvas ref={canvasRef} aria-hidden="true" />
              {!camActive && (
                <div className="camera-placeholder">
                  <p style={{ margin: 0 }}>
                    Click <strong>Verify with Webcam</strong> when you want to test forming{' '}
                    <strong>{selectedSignObj.name}</strong>.
                  </p>
                </div>
              )}
            </div>

            <div className="notice-box" style={{ marginTop: 12 }} aria-live="polite">
              {liveStatus}
            </div>
          </section>
        </div>
      ) : (
        <section className="card" style={{ maxWidth: 740 }}>
          {quizFinished ? (
            <div>
              <span className="badge badge-teal">Quiz Complete</span>
              <h2 style={{ margin: '10px 0 8px' }}>
                Your Score: {score} / {QUIZ_QUESTIONS.length}
              </h2>
              <p className="muted">
                Review any missed concepts in the Sign Reference tab or try the quiz again.
              </p>
              <button type="button" className="btn btn-primary" onClick={handleRestartQuiz}>
                Restart Quiz
              </button>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span className="badge badge-indigo">
                  Question {questionIndex + 1} of {QUIZ_QUESTIONS.length}
                </span>
                <span className="muted" style={{ fontSize: '0.9rem' }}>
                  Current Score: {score}
                </span>
              </div>

              <h2 style={{ margin: '0 0 16px', fontSize: '1.2rem' }}>{currentQuestion.prompt}</h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {currentQuestion.options.map((optionText, idx) => (
                  <button
                    key={optionText}
                    type="button"
                    className="quiz-option"
                    aria-pressed={selectedOption === idx}
                    disabled={checkedAnswer}
                    onClick={() => setSelectedOption(idx)}
                  >
                    {optionText}
                  </button>
                ))}
              </div>

              {checkedAnswer && (
                <div
                  className={`notice-box ${
                    selectedOption === currentQuestion.correctIndex ? 'notice-success' : 'notice-warning'
                  }`}
                  role="status"
                  style={{ marginTop: 14 }}
                >
                  <strong>
                    {selectedOption === currentQuestion.correctIndex ? 'Correct!' : 'Not quite.'}
                  </strong>{' '}
                  {currentQuestion.explanation}
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
                {!checkedAnswer ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={selectedOption === null}
                    onClick={handleCheckAnswer}
                  >
                    Check Answer
                  </button>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={handleNextQuestion}>
                    {questionIndex + 1 < QUIZ_QUESTIONS.length ? 'Next Question' : 'Finish Quiz'}
                  </button>
                )}
                <button type="button" className="btn btn-secondary" onClick={handleRestartQuiz}>
                  Restart
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
