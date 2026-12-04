import { describe, expect, it } from 'vitest';
import { classifyStaticHandPose, formatQueueDemo } from './gestureClassifier';
import { buildSyntheticHand } from '../test/syntheticHand';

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
