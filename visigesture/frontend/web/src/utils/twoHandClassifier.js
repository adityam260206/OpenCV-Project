/**
 * Two-handed static sign rules (MediaPipe Hands with maxNumHands = 2).
 *
 * HELP (ASL): a closed fist (thumb up, "A" handshape) resting on the flat open palm of the
 * other hand. The real sign also lifts both hands upward; this rule recognizes the
 * held configuration only and reports a heuristic score, not a probability.
 */
import { describeHandShape } from './gestureClassifier';

export const TWO_HAND_SIGNS = ['HELP'];

function centroid(landmarks) {
  const sum = landmarks.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / landmarks.length, y: sum.y / landmarks.length };
}

export function classifyTwoHandPose(handA, handB) {
  const shapeA = describeHandShape(handA);
  const shapeB = describeHandShape(handB);
  if (!shapeA || !shapeB) {
    return null;
  }

  let fist = null;
  let flat = null;
  if (shapeA.isFist && shapeB.isFlat) {
    fist = { lm: handA, shape: shapeA };
    flat = { lm: handB, shape: shapeB };
  } else if (shapeB.isFist && shapeA.isFlat) {
    fist = { lm: handB, shape: shapeB };
    flat = { lm: handA, shape: shapeA };
  } else {
    return null;
  }

  const fistCenter = centroid(fist.lm);
  // Palm centre of the flat hand: midpoint between wrist and middle-finger base
  const palmCenter = {
    x: (flat.lm[0].x + flat.lm[9].x) / 2,
    y: (flat.lm[0].y + flat.lm[9].y) / 2,
  };
  const scale = flat.shape.palmSize;
  const horizontalGap = Math.abs(fistCenter.x - palmCenter.x) / scale;
  const verticalGap = (palmCenter.y - fistCenter.y) / scale; // positive = fist above palm

  if (horizontalGap < 1.3 && verticalGap > -0.3 && verticalGap < 1.6) {
    const closeness = Math.max(0, 1.3 - horizontalGap) / 1.3;
    return {
      sign: 'HELP',
      isKnown: true,
      heuristicScore: Number((0.66 + closeness * 0.14).toFixed(2)),
      matchedRule: 'fist_resting_on_flat_palm',
      engine: 'two-hand',
      description: 'One closed fist rests on the open flat palm of the other hand (ASL HELP, held position).',
    };
  }
  return null;
}
