import { describe, expect, it } from 'vitest';
import { classifyStaticHandPose, formatQueueDemo } from './gestureClassifier';

/**
 * Helper to synthesize 21 MediaPipe-style normalized landmarks for unit testing
 * geometric rules without requiring a real webcam.
 */
function buildSyntheticHand({
  thumb = 'tucked', // 'out' | 'tucked' | 'side' | 'pinchIndex'
  index = 'curled', // 'extended' | 'curled' | 'curved'
  middle = 'curled',
  ring = 'curled',
  pinky = 'curled',
  spread = 0.04,
} = {}) {
  const pts = new Array(21);
  pts[0] = { x: 0.5, y: 0.85, z: 0 }; // WRIST

  // Helper for fingers 5..20
  const fingerSpec = [
    { baseX: 0.42 - spread * 1.2, state: index, start: 5 },
    { baseX: 0.48 - spread * 0.3, state: middle, start: 9 },
    { baseX: 0.54 + spread * 0.4, state: ring, start: 13 },
    { baseX: 0.60 + spread * 1.1, state: pinky, start: 17 },
  ];

  for (const { baseX, state, start } of fingerSpec) {
    const mcp = { x: baseX, y: 0.6, z: 0 };
    pts[start] = mcp;
    if (state === 'extended') {
      pts[start + 1] = { x: baseX, y: 0.48, z: 0 };
      pts[start + 2] = { x: baseX, y: 0.38, z: 0 };
      pts[start + 3] = { x: baseX, y: 0.28, z: 0 };
    } else if (state === 'curved') {
      pts[start + 1] = { x: baseX - 0.03, y: 0.5, z: 0 };
      pts[start + 2] = { x: baseX - 0.07, y: 0.46, z: 0 };
      pts[start + 3] = { x: baseX - 0.1, y: 0.52, z: 0 };
    } else {
      // curled into palm
      pts[start + 1] = { x: baseX, y: 0.54, z: 0 };
      pts[start + 2] = { x: baseX, y: 0.63, z: 0 };
      pts[start + 3] = { x: baseX, y: 0.68, z: 0 };
    }
  }

  // Thumb (1..4)
  pts[1] = { x: 0.4, y: 0.76, z: 0 };
  pts[2] = { x: 0.36, y: 0.68, z: 0 };
  if (thumb === 'out') {
    pts[3] = { x: 0.26, y: 0.64, z: 0 };
    pts[4] = { x: 0.18, y: 0.6, z: 0 };
  } else if (thumb === 'side') {
    pts[3] = { x: 0.34, y: 0.58, z: 0 };
    pts[4] = { x: 0.35, y: 0.5, z: 0 };
  } else if (thumb === 'pinchIndex') {
    pts[3] = { x: 0.34, y: 0.58, z: 0 };
    pts[4] = { x: pts[8].x - 0.02, y: pts[8].y + 0.01, z: 0 };
  } else {
    // tucked across palm toward ring/pinky MCP
    pts[3] = { x: 0.44, y: 0.62, z: 0 };
    pts[4] = { x: 0.52, y: 0.61, z: 0 };
  }

  return pts;
}

describe('classifyStaticHandPose', () => {
  it('returns Unknown for missing or incomplete landmarks', () => {
    expect(classifyStaticHandPose(null).isKnown).toBe(false);
    expect(classifyStaticHandPose([]).sign).toBe('Unknown');
  });

  it('recognizes V sign when index and middle are extended and spread', () => {
    const hand = buildSyntheticHand({
      thumb: 'tucked',
      index: 'extended',
      middle: 'extended',
      ring: 'curled',
      pinky: 'curled',
      spread: 0.08,
    });
    const result = classifyStaticHandPose(hand);
    expect(result.isKnown).toBe(true);
    expect(result.sign).toBe('V');
    expect(result.heuristicScore).toBeGreaterThan(0.7);
  });

  it('recognizes L sign when thumb and index are extended', () => {
    const hand = buildSyntheticHand({
      thumb: 'out',
      index: 'extended',
      middle: 'curled',
      ring: 'curled',
      pinky: 'curled',
    });
    const result = classifyStaticHandPose(hand);
    expect(result.isKnown).toBe(true);
    expect(result.sign).toBe('L');
  });

  it('recognizes I LOVE YOU when thumb, index, and pinky are extended', () => {
    const hand = buildSyntheticHand({
      thumb: 'out',
      index: 'extended',
      middle: 'curled',
      ring: 'curled',
      pinky: 'extended',
    });
    const result = classifyStaticHandPose(hand);
    expect(result.isKnown).toBe(true);
    expect(result.sign).toBe('I LOVE YOU');
  });

  it('recognizes Y and I distinctly based on thumb extension', () => {
    const yHand = buildSyntheticHand({ thumb: 'out', pinky: 'extended' });
    expect(classifyStaticHandPose(yHand).sign).toBe('Y');

    const iHand = buildSyntheticHand({ thumb: 'tucked', pinky: 'extended' });
    expect(classifyStaticHandPose(iHand).sign).toBe('I');
  });

  it('recognizes F when index pinches thumb and three fingers stay up', () => {
    const fHand = buildSyntheticHand({
      index: 'curved',
      middle: 'extended',
      ring: 'extended',
      pinky: 'extended',
      thumb: 'pinchIndex',
    });
    expect(classifyStaticHandPose(fHand).sign).toBe('F');
  });

  it('recognizes HELLO vs B based on thumb and spread', () => {
    const helloHand = buildSyntheticHand({
      thumb: 'out',
      index: 'extended',
      middle: 'extended',
      ring: 'extended',
      pinky: 'extended',
      spread: 0.06,
    });
    expect(classifyStaticHandPose(helloHand).sign).toBe('HELLO');

    const bHand = buildSyntheticHand({
      thumb: 'tucked',
      index: 'extended',
      middle: 'extended',
      ring: 'extended',
      pinky: 'extended',
      spread: 0.0,
    });
    expect(classifyStaticHandPose(bHand).sign).toBe('B');
  });

  it('returns Unknown for unsupported arbitrary poses like ring-only extended', () => {
    const unsupported = buildSyntheticHand({
      thumb: 'tucked',
      index: 'curled',
      middle: 'curled',
      ring: 'extended',
      pinky: 'curled',
    });
    const result = classifyStaticHandPose(unsupported);
    expect(result.isKnown).toBe(false);
    expect(result.sign).toBe('Unknown');
  });
});

describe('formatQueueDemo', () => {
  it('joins fingerspelled letters and separates words cleanly', () => {
    expect(formatQueueDemo(['H', 'I', 'HELLO'])).toBe('HI Hello (rule-based queue join demo)');
    expect(formatQueueDemo([])).toBe('');
  });
});
