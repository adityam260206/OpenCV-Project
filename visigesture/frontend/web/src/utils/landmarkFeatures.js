/**
 * Converts 21 MediaPipe hand landmarks into a position- and scale-invariant feature vector
 * for the trainable classifiers: coordinates are made relative to the wrist and divided by
 * palm size (wrist -> middle-finger MCP). 21 points x (x, y, z) = 63 features.
 */
export const FEATURE_LENGTH = 63;
export const SEQUENCE_LENGTH = 30;

export function landmarksToFeatures(landmarks) {
  if (!Array.isArray(landmarks) || landmarks.length < 21) {
    return null;
  }
  const wrist = landmarks[0];
  const mid = landmarks[9];
  const palm = Math.hypot(mid.x - wrist.x, mid.y - wrist.y);
  if (!Number.isFinite(palm) || palm < 0.02) {
    return null;
  }
  const out = new Array(FEATURE_LENGTH);
  for (let i = 0; i < 21; i += 1) {
    const p = landmarks[i];
    out[i * 3] = (p.x - wrist.x) / palm;
    out[i * 3 + 1] = (p.y - wrist.y) / palm;
    out[i * 3 + 2] = ((p.z ?? 0) - (wrist.z ?? 0)) / palm;
  }
  return out;
}

/**
 * Resamples a variable-length list of feature frames to exactly `length` frames by
 * nearest-index sampling, so recordings of different speeds fit the LSTM input.
 */
export function resampleSequence(frames, length = SEQUENCE_LENGTH) {
  if (!frames.length) return null;
  const out = [];
  for (let i = 0; i < length; i += 1) {
    const idx = Math.round((i * (frames.length - 1)) / Math.max(1, length - 1));
    out.push(frames[idx]);
  }
  return out;
}

/** Deterministic shuffle + split so validation accuracy is measured on held-out samples. */
export function splitDataset(samples, validationShare = 0.2, seed = 7) {
  const shuffled = [...samples];
  let state = seed;
  const rand = () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const valCount = Math.max(1, Math.floor(shuffled.length * validationShare));
  return { validation: shuffled.slice(0, valCount), training: shuffled.slice(valCount) };
}
