/**
 * Motion (dynamic) sign recognizer for ASL J and Z.
 *
 * A single frame cannot represent J or Z, so this module keeps a short sliding window of
 * landmark positions (~1.5 s) and matches the fingertip trajectory with geometric rules:
 *   J - "I" handshape (pinky up) whose pinky tip travels down and then hooks sideways.
 *   Z - index-only handshape whose index tip zig-zags (two horizontal reversals) while
 *       moving downward overall.
 * Trajectories are normalized by palm size, and both mirror directions are accepted
 * because webcams are often mirrored. Output is a heuristic score, not a probability.
 */
import { describeHandShape } from './gestureClassifier';

const PINKY_TIP = 20;
const INDEX_TIP = 8;

export const MOTION_SIGNS = ['J', 'Z'];

export class MotionTracker {
  constructor({ windowMs = 1500, minFrames = 10 } = {}) {
    this.windowMs = windowMs;
    this.minFrames = minFrames;
    this.frames = [];
  }

  reset() {
    this.frames = [];
  }

  /**
   * Adds one frame of single-hand landmarks. Returns a recognition result when a full
   * J or Z trajectory has just been completed, otherwise null.
   */
  push(landmarks, timestampMs = Date.now()) {
    const shape = describeHandShape(landmarks);
    if (!shape) {
      return null;
    }
    this.frames.push({
      t: timestampMs,
      palm: shape.palmSize,
      pinkyOnly: shape.isPinkyOnly,
      indexOnly: shape.isIndexOnly,
      pinky: { x: landmarks[PINKY_TIP].x, y: landmarks[PINKY_TIP].y },
      index: { x: landmarks[INDEX_TIP].x, y: landmarks[INDEX_TIP].y },
    });
    const cutoff = timestampMs - this.windowMs;
    while (this.frames.length && this.frames[0].t < cutoff) {
      this.frames.shift();
    }
    if (this.frames.length < this.minFrames) {
      return null;
    }

    const result = detectJ(this.frames) || detectZ(this.frames);
    if (result) {
      this.reset(); // one trajectory -> one sign
    }
    return result;
  }
}

function shareOf(frames, key) {
  return frames.filter((f) => f[key]).length / frames.length;
}

function meanPalm(frames) {
  return frames.reduce((sum, f) => sum + f.palm, 0) / frames.length;
}

function pathLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return total;
}

export function detectJ(frames) {
  if (shareOf(frames, 'pinkyOnly') < 0.6) return null;
  const palm = meanPalm(frames);
  const pts = frames.map((f) => f.pinky);

  let lowestIdx = 0;
  pts.forEach((p, i) => {
    if (p.y > pts[lowestIdx].y) lowestIdx = i;
  });
  const drop = (pts[lowestIdx].y - pts[0].y) / palm;
  const after = pts.slice(lowestIdx);
  const hook = after.length > 1 ? Math.abs(after[after.length - 1].x - after[0].x) / palm : 0;
  const travel = pathLength(pts) / palm;

  if (drop >= 0.45 && hook >= 0.25 && travel >= 0.9) {
    const score = Math.min(0.85, 0.62 + Math.min(drop, 1.2) * 0.1 + Math.min(hook, 0.8) * 0.1);
    return {
      sign: 'J',
      isKnown: true,
      heuristicScore: Number(score.toFixed(2)),
      matchedRule: 'pinky_trajectory_down_then_hook',
      engine: 'motion',
      description: 'Pinky ("I" handshape) traced downward and hooked to the side: J trajectory.',
    };
  }
  return null;
}

export function detectZ(frames) {
  if (shareOf(frames, 'indexOnly') < 0.6) return null;
  const palm = meanPalm(frames);
  const pts = frames.map((f) => f.index);

  // Count significant horizontal direction reversals
  const minLeg = 0.35 * palm;
  let reversals = 0;
  let dir = 0;
  let anchorX = pts[0].x;
  for (const p of pts) {
    const dx = p.x - anchorX;
    if (Math.abs(dx) >= minLeg) {
      const newDir = Math.sign(dx);
      if (dir !== 0 && newDir !== dir) reversals += 1;
      dir = newDir;
      anchorX = p.x;
    }
  }
  const descent = (pts[pts.length - 1].y - pts[0].y) / palm;

  if (reversals >= 2 && descent >= 0.25) {
    const score = Math.min(0.85, 0.66 + Math.min(descent, 1) * 0.12);
    return {
      sign: 'Z',
      isKnown: true,
      heuristicScore: Number(score.toFixed(2)),
      matchedRule: 'index_zigzag_trajectory',
      engine: 'motion',
      description: 'Index finger traced a zig-zag (two direction changes) moving downward: Z trajectory.',
    };
  }
  return null;
}
