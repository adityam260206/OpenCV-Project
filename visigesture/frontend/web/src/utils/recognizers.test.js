import { describe, expect, it } from 'vitest';
import { classifyStaticHandPose } from './gestureClassifier';
import { MotionTracker } from './motionClassifier';
import { classifyTwoHandPose } from './twoHandClassifier';
import { landmarksToFeatures, resampleSequence, splitDataset } from './landmarkFeatures';
import { createRecognitionEngine } from './recognitionEngine';
import { buildSyntheticHand, rotateHand, shiftHand } from '../test/syntheticHand';

const twoUp = (opts = {}) =>
  buildSyntheticHand({ thumb: 'tucked', index: 'extended', middle: 'extended', ring: 'curled', pinky: 'curled', ...opts });

describe('v0.2 static rules (orientation-aware letters)', () => {
  it('recognizes U when index and middle are together', () => {
    expect(classifyStaticHandPose(twoUp({ spread: 0 })).sign).toBe('U');
  });

  it('recognizes R when index and middle tips are crossed', () => {
    const hand = twoUp({ spread: 0 });
    // Index (base x 0.42) leans right, middle (base x 0.48) leans left so the tips cross
    hand[6] = { x: 0.44, y: 0.48, z: 0 };
    hand[7] = { x: 0.46, y: 0.38, z: 0 };
    hand[8] = { x: 0.49, y: 0.28, z: 0 };
    hand[10] = { x: 0.46, y: 0.48, z: 0 };
    hand[11] = { x: 0.44, y: 0.38, z: 0 };
    hand[12] = { x: 0.41, y: 0.28, z: 0 };
    expect(classifyStaticHandPose(hand).sign).toBe('R');
  });

  it('recognizes K when the thumb tip rests between index and middle', () => {
    const hand = twoUp({ spread: 0.08 });
    hand[4] = { x: hand[10].x - 0.02, y: hand[10].y + 0.03, z: 0 };
    expect(classifyStaticHandPose(hand).sign).toBe('K');
  });

  it('recognizes H and G when fingers point sideways', () => {
    expect(classifyStaticHandPose(rotateHand(twoUp({ spread: 0 }), -90)).sign).toBe('H');
    const indexOnly = buildSyntheticHand({ thumb: 'tucked', index: 'extended' });
    expect(classifyStaticHandPose(indexOnly).sign).toBe('D');
    expect(classifyStaticHandPose(rotateHand(indexOnly, -90)).sign).toBe('G');
  });

  it('recognizes P and Q when the hand points down', () => {
    expect(classifyStaticHandPose(rotateHand(twoUp({ spread: 0.08 }), 180)).sign).toBe('P');
    const gShape = buildSyntheticHand({ thumb: 'side', index: 'extended' });
    expect(classifyStaticHandPose(rotateHand(gShape, 180)).sign).toBe('Q');
  });

  it('recognizes X for a hooked index finger', () => {
    const hand = buildSyntheticHand({ thumb: 'tucked' });
    hand[6] = { x: 0.42, y: 0.46, z: 0 }; // PIP raised
    hand[7] = { x: 0.4, y: 0.4, z: 0 }; // DIP highest point
    hand[8] = { x: 0.37, y: 0.45, z: 0 }; // tip hooks back down
    expect(classifyStaticHandPose(hand).sign).toBe('X');
    // A plain closed fist must still be S, not X
    expect(classifyStaticHandPose(buildSyntheticHand({ thumb: 'tucked' })).sign).toBe('S');
  });
});

describe('MotionTracker (J and Z)', () => {
  const feed = (tracker, base, path) => {
    let result = null;
    path.forEach(([dx, dy], i) => {
      const r = tracker.push(shiftHand(base, dx, dy), 1000 + i * 50);
      if (r) result = r;
    });
    return result;
  };

  it('detects J from an I-handshape trajectory that drops then hooks', () => {
    const iHand = buildSyntheticHand({ thumb: 'tucked', pinky: 'extended' });
    const path = [];
    for (let i = 0; i <= 10; i += 1) path.push([0, (0.18 * i) / 10]);
    for (let i = 1; i <= 6; i += 1) path.push([(-0.1 * i) / 6, 0.18]);
    const result = feed(new MotionTracker(), iHand, path);
    expect(result?.sign).toBe('J');
    expect(result.engine).toBe('motion');
  });

  it('detects Z from an index-only zig-zag moving down', () => {
    const dHand = buildSyntheticHand({ thumb: 'tucked', index: 'extended' });
    const path = [];
    for (let i = 0; i <= 6; i += 1) path.push([(0.12 * i) / 6, 0]);
    for (let i = 1; i <= 6; i += 1) path.push([0.12 - (0.12 * i) / 6, (0.1 * i) / 6]);
    for (let i = 1; i <= 6; i += 1) path.push([(0.12 * i) / 6, 0.1]);
    expect(feed(new MotionTracker(), dHand, path)?.sign).toBe('Z');
  });

  it('emits nothing for a hand held still', () => {
    const iHand = buildSyntheticHand({ thumb: 'tucked', pinky: 'extended' });
    const still = Array.from({ length: 20 }, () => [0, 0]);
    expect(feed(new MotionTracker(), iHand, still)).toBeNull();
  });
});

describe('classifyTwoHandPose (HELP)', () => {
  const fist = buildSyntheticHand();
  const flat = buildSyntheticHand({ index: 'extended', middle: 'extended', ring: 'extended', pinky: 'extended' });

  it('recognizes a fist resting on a flat palm', () => {
    const result = classifyTwoHandPose(fist, shiftHand(flat, 0, 0.25));
    expect(result?.sign).toBe('HELP');
    expect(classifyTwoHandPose(shiftHand(flat, 0, 0.25), fist)?.sign).toBe('HELP');
  });

  it('rejects hands that are far apart or the wrong shapes', () => {
    expect(classifyTwoHandPose(fist, shiftHand(flat, 0.6, 0.25))).toBeNull();
    expect(classifyTwoHandPose(flat, flat)).toBeNull();
  });
});

describe('landmark features and recognition engine', () => {
  it('produces translation-invariant 63-value feature vectors', () => {
    const hand = buildSyntheticHand({ index: 'extended' });
    const a = landmarksToFeatures(hand);
    const b = landmarksToFeatures(shiftHand(hand, 0.2, -0.1));
    expect(a).toHaveLength(63);
    a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 6));
    expect(landmarksToFeatures([])).toBeNull();
  });

  it('resamples sequences and splits datasets deterministically', () => {
    expect(resampleSequence([[1], [2], [3]], 5)).toEqual([[1], [2], [2], [3], [3]]);
    const samples = Array.from({ length: 10 }, (_, i) => ({ label: i % 2 ? 'A' : 'B', id: i }));
    const split = splitDataset(samples, 0.2);
    expect(split.validation).toHaveLength(2);
    expect(split.training).toHaveLength(8);
    expect(splitDataset(samples, 0.2)).toEqual(split);
  });

  it('routes two hands to the two-hand rules and one hand to the static rules', () => {
    const engine = createRecognitionEngine();
    const fist = buildSyntheticHand();
    const flat = buildSyntheticHand({ index: 'extended', middle: 'extended', ring: 'extended', pinky: 'extended' });
    expect(engine.process([fist, shiftHand(flat, 0, 0.25)]).frame.sign).toBe('HELP');
    const one = engine.process([buildSyntheticHand({ thumb: 'out', index: 'extended' })]);
    expect(one.frame.sign).toBe('L');
    expect(one.frame.engine).toBe('rules');
    expect(engine.process([]).frame).toBeNull();
  });

  it('uses a trained static model when provided and rejects low confidence', () => {
    const confident = { predict: () => ({ label: 'E', confidence: 0.95 }) };
    const unsure = { predict: () => ({ label: 'E', confidence: 0.4 }) };
    const hand = [buildSyntheticHand()];
    expect(createRecognitionEngine({ staticModel: confident }).process(hand).frame).toMatchObject({
      sign: 'E',
      engine: 'custom-model',
      isKnown: true,
    });
    expect(createRecognitionEngine({ staticModel: unsure }).process(hand).frame.isKnown).toBe(false);
  });
});
