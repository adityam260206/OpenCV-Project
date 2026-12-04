/**
 * Combines VisiGesture's recognizers into one per-frame pipeline:
 *
 *   two hands visible  -> two-hand rules (HELP)
 *   one hand           -> static pose: user-trained MLP (if enabled) or geometric rules
 *   every frame        -> motion tracker (J, Z) and optional user-trained LSTM over 30 frames
 *
 * process() returns:
 *   frame - the per-frame prediction (goes through the 6-frame stability filter)
 *   event - a completed dynamic sign (J/Z or LSTM), already temporally integrated, so it is
 *           queued directly (still subject to the duplicate cooldown)
 */
import { classifyStaticHandPose } from './gestureClassifier';
import { MotionTracker } from './motionClassifier';
import { classifyTwoHandPose } from './twoHandClassifier';
import { SEQUENCE_LENGTH, landmarksToFeatures } from './landmarkFeatures';

export const MIN_MODEL_CONFIDENCE = 0.8;
const SEQUENCE_STRIDE = 10;

export function createRecognitionEngine({ staticModel = null, sequenceModel = null } = {}) {
  const motion = new MotionTracker();
  let sequenceBuffer = [];
  let framesSincePrediction = 0;

  function classifyStatic(hand) {
    if (staticModel) {
      const features = landmarksToFeatures(hand);
      if (!features) {
        return { sign: 'Unknown', isKnown: false, heuristicScore: 0, engine: 'custom-model', description: 'Hand too small to evaluate.' };
      }
      const { label, confidence } = staticModel.predict(features);
      if (confidence >= MIN_MODEL_CONFIDENCE) {
        return {
          sign: label,
          isKnown: true,
          heuristicScore: Number(confidence.toFixed(2)),
          engine: 'custom-model',
          description: `Your trained landmark MLP (softmax ${(confidence * 100).toFixed(0)}%, calibrated only on your own recordings).`,
        };
      }
      return {
        sign: 'Unknown',
        isKnown: false,
        heuristicScore: 0,
        engine: 'custom-model',
        description: `Trained model is unsure (best guess ${label}, ${(confidence * 100).toFixed(0)}%).`,
      };
    }
    return { ...classifyStaticHandPose(hand), engine: 'rules' };
  }

  function runSequenceModel(hand) {
    if (!sequenceModel) return null;
    const features = landmarksToFeatures(hand);
    if (!features) return null;
    sequenceBuffer.push(features);
    if (sequenceBuffer.length > SEQUENCE_LENGTH) sequenceBuffer.shift();
    framesSincePrediction += 1;
    if (sequenceBuffer.length < SEQUENCE_LENGTH || framesSincePrediction < SEQUENCE_STRIDE) return null;
    framesSincePrediction = 0;
    const { label, confidence } = sequenceModel.predict(sequenceBuffer);
    if (confidence < 0.9 || label === 'NONE') return null;
    sequenceBuffer = [];
    return {
      sign: label,
      isKnown: true,
      heuristicScore: Number(confidence.toFixed(2)),
      engine: 'custom-model',
      description: `Your trained LSTM recognized a ${SEQUENCE_LENGTH}-frame motion (softmax ${(confidence * 100).toFixed(0)}%).`,
    };
  }

  return {
    process(hands, timestampMs = Date.now()) {
      if (!Array.isArray(hands) || hands.length === 0) {
        sequenceBuffer = [];
        return { frame: null, event: null };
      }
      const primary = hands[0];

      let frame = null;
      if (hands.length >= 2) {
        frame = classifyTwoHandPose(hands[0], hands[1]);
      }
      frame ??= classifyStatic(primary);

      const event = motion.push(primary, timestampMs) || runSequenceModel(primary);
      return { frame, event };
    },
    reset() {
      motion.reset();
      sequenceBuffer = [];
      framesSincePrediction = 0;
    },
  };
}
