/**
 * Rule-based static hand-pose classifier for MediaPipe Hands (21 landmarks).
 *
 * Technical honesty notes:
 * - Operates on a single static frame of 21 normalized 2D/3D hand landmarks.
 * - Cannot recognize motion-based ASL letters such as J and Z, two-handed signs,
 *   facial grammar, or continuous signing.
 * - Outputs a heuristic score (0..1) reflecting geometric rule closeness, NOT a
 *   calibrated neural-network probability.
 */

export const SUPPORTED_POSE_LABELS = [
  'A',
  'B',
  'C',
  'D',
  'F',
  'I',
  'L',
  'O',
  'S',
  'V',
  'W',
  'Y',
  'HELLO',
  'I LOVE YOU',
];

const LM = {
  WRIST: 0,
  THUMB_CMC: 1,
  THUMB_MCP: 2,
  THUMB_IP: 3,
  THUMB_TIP: 4,
  INDEX_MCP: 5,
  INDEX_PIP: 6,
  INDEX_DIP: 7,
  INDEX_TIP: 8,
  MIDDLE_MCP: 9,
  MIDDLE_PIP: 10,
  MIDDLE_DIP: 11,
  MIDDLE_TIP: 12,
  RING_MCP: 13,
  RING_PIP: 14,
  RING_DIP: 15,
  RING_TIP: 16,
  PINKY_MCP: 17,
  PINKY_PIP: 18,
  PINKY_DIP: 19,
  PINKY_TIP: 20,
};

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function angleDeg(a, b, c) {
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;
  const mag1 = Math.hypot(abx, aby);
  const mag2 = Math.hypot(cbx, cby);
  if (mag1 < 1e-6 || mag2 < 1e-6) return 0;
  const cos = Math.max(-1, Math.min(1, (abx * cbx + aby * cby) / (mag1 * mag2)));
  return (Math.acos(cos) * 180) / Math.PI;
}

function getFingerState(landmarks, mcpIdx, pipIdx, dipIdx, tipIdx, palmSize) {
  const wrist = landmarks[LM.WRIST];
  const mcp = landmarks[mcpIdx];
  const pip = landmarks[pipIdx];
  const dip = landmarks[dipIdx];
  const tip = landmarks[tipIdx];

  const wristToTip = dist2D(wrist, tip) / palmSize;
  const wristToPip = dist2D(wrist, pip) / palmSize;
  const pipAngle = angleDeg(mcp, pip, dip);
  const dipAngle = angleDeg(pip, dip, tip);

  const extended = wristToTip > wristToPip * 1.18 && pipAngle > 145 && dipAngle > 145;
  const curled = wristToTip < wristToPip * 1.05 || (pipAngle < 120 && wristToTip < 1.35);
  const curved = !extended && !curled;

  return { extended, curled, curved, wristToTip, pipAngle, dipAngle };
}

function getThumbState(landmarks, palmSize) {
  const thumbMcp = landmarks[LM.THUMB_MCP];
  const thumbIp = landmarks[LM.THUMB_IP];
  const thumbTip = landmarks[LM.THUMB_TIP];
  const indexMcp = landmarks[LM.INDEX_MCP];
  const middleMcp = landmarks[LM.MIDDLE_MCP];
  const pinkyMcp = landmarks[LM.PINKY_MCP];

  const ipAngle = angleDeg(thumbMcp, thumbIp, thumbTip);
  const tipToIndexMcp = dist2D(thumbTip, indexMcp) / palmSize;
  const tipToMiddleMcp = dist2D(thumbTip, middleMcp) / palmSize;
  const tipToPinkyMcp = dist2D(thumbTip, pinkyMcp) / palmSize;

  // Extended outward when thumb is straight and away from the inner palm
  const extendedOut = ipAngle > 145 && tipToIndexMcp > 0.52 && tipToMiddleMcp > 0.72;
  // Tucked across palm toward middle/ring/pinky base
  const tuckedAcrossPalm = tipToPinkyMcp < 0.92 || tipToMiddleMcp < 0.56;
  // Upright beside index base (for ASL A)
  const uprightBesideFist = !tuckedAcrossPalm && tipToIndexMcp >= 0.25 && tipToIndexMcp <= 0.78;

  return {
    ipAngle,
    tipToIndexMcp,
    tipToMiddleMcp,
    tipToPinkyMcp,
    extendedOut,
    tuckedAcrossPalm,
    uprightBesideFist,
  };
}

function unknownResult(reason = 'Pose did not match any supported static rule.') {
  return {
    sign: 'Unknown',
    isKnown: false,
    heuristicScore: 0,
    matchedRule: 'unknown_fallback',
    description: reason,
  };
}

/**
 * Classifies a 21-point MediaPipe hand landmark array into a supported static sign
 * or returns an explicit Unknown fallback.
 */
export function classifyStaticHandPose(landmarks) {
  if (!Array.isArray(landmarks) || landmarks.length < 21) {
    return unknownResult('Waiting for a complete 21-point hand landmark set.');
  }

  const palmSize = dist2D(landmarks[LM.WRIST], landmarks[LM.MIDDLE_MCP]);
  if (!Number.isFinite(palmSize) || palmSize < 0.02) {
    return unknownResult('Hand landmarks are too small or collapsed to evaluate.');
  }

  const index = getFingerState(landmarks, LM.INDEX_MCP, LM.INDEX_PIP, LM.INDEX_DIP, LM.INDEX_TIP, palmSize);
  const middle = getFingerState(landmarks, LM.MIDDLE_MCP, LM.MIDDLE_PIP, LM.MIDDLE_DIP, LM.MIDDLE_TIP, palmSize);
  const ring = getFingerState(landmarks, LM.RING_MCP, LM.RING_PIP, LM.RING_DIP, LM.RING_TIP, palmSize);
  const pinky = getFingerState(landmarks, LM.PINKY_MCP, LM.PINKY_PIP, LM.PINKY_DIP, LM.PINKY_TIP, palmSize);
  const thumb = getThumbState(landmarks, palmSize);

  const thumbTip = landmarks[LM.THUMB_TIP];
  const indexTip = landmarks[LM.INDEX_TIP];
  const middleTip = landmarks[LM.MIDDLE_TIP];
  const ringTip = landmarks[LM.RING_TIP];

  const thumbToIndexTip = dist2D(thumbTip, indexTip) / palmSize;
  const thumbToMiddleTip = dist2D(thumbTip, middleTip) / palmSize;
  const indexToMiddleTip = dist2D(indexTip, middleTip) / palmSize;
  const middleToRingTip = dist2D(middleTip, ringTip) / palmSize;

  // 1. Pinch + 3 extended fingers => F
  if (thumbToIndexTip < 0.38 && !index.extended && middle.extended && ring.extended && pinky.extended) {
    const score = Math.min(0.95, 0.72 + (0.38 - thumbToIndexTip) * 0.6);
    return {
      sign: 'F',
      isKnown: true,
      heuristicScore: Number(score.toFixed(2)),
      matchedRule: 'thumb_index_pinch_three_up',
      description: 'Thumb and index fingertips meet while middle, ring, and pinky fingers extend.',
    };
  }

  // 2. All four fingers extended => HELLO (5 open palm) or B (flat together, thumb tucked)
  if (index.extended && middle.extended && ring.extended && pinky.extended) {
    const spread = (indexToMiddleTip + middleToRingTip) / 2;
    if (thumb.extendedOut && spread > 0.28) {
      return {
        sign: 'HELLO',
        isKnown: true,
        heuristicScore: 0.86,
        matchedRule: 'five_fingers_open_spread',
        description: 'All four fingers and thumb extended with natural spread (static open-palm greeting).',
      };
    }
    if (thumb.tuckedAcrossPalm && spread < 0.42) {
      return {
        sign: 'B',
        isKnown: true,
        heuristicScore: 0.84,
        matchedRule: 'four_fingers_flat_thumb_tucked',
        description: 'Four fingers straight and close together with thumb tucked across palm.',
      };
    }
    return unknownResult('Open hand detected, but thumb/spread fell between B and HELLO rules.');
  }

  // 3. Index, middle, ring extended; pinky curled => W
  if (index.extended && middle.extended && ring.extended && pinky.curled) {
    return {
      sign: 'W',
      isKnown: true,
      heuristicScore: 0.84,
      matchedRule: 'three_fingers_up_pinky_curled',
      description: 'Index, middle, and ring fingers extended while pinky is curled.',
    };
  }

  // 4. Index and middle extended; ring and pinky curled => V (require spread)
  if (index.extended && middle.extended && ring.curled && pinky.curled) {
    if (indexToMiddleTip >= 0.28 && !thumb.extendedOut) {
      return {
        sign: 'V',
        isKnown: true,
        heuristicScore: 0.85,
        matchedRule: 'index_middle_spread_v',
        description: 'Index and middle fingers extended and separated into a V shape.',
      };
    }
    return unknownResult('Two fingers raised, but finger spread or thumb did not match V.');
  }

  // 5. Thumb + Index + Pinky extended; middle + ring curled => I LOVE YOU
  if (thumb.extendedOut && index.extended && middle.curled && ring.curled && pinky.extended) {
    return {
      sign: 'I LOVE YOU',
      isKnown: true,
      heuristicScore: 0.88,
      matchedRule: 'thumb_index_pinky_extended',
      description: 'Thumb, index, and pinky extended with middle and ring curled (ASL ILY).',
    };
  }

  // 6. Thumb + Index extended; middle + ring + pinky curled => L
  if (thumb.extendedOut && index.extended && middle.curled && ring.curled && pinky.curled) {
    if (thumbToIndexTip > 0.78) {
      return {
        sign: 'L',
        isKnown: true,
        heuristicScore: 0.87,
        matchedRule: 'thumb_index_l_shape',
        description: 'Thumb and index finger extended in an L shape with remaining fingers curled.',
      };
    }
  }

  // 7. Index only extended; middle/ring/pinky curled; thumb tucked => D
  if (!thumb.extendedOut && index.extended && middle.curled && ring.curled && pinky.curled) {
    return {
      sign: 'D',
      isKnown: true,
      heuristicScore: 0.82,
      matchedRule: 'index_up_others_curled',
      description: 'Index finger straight up with middle, ring, and pinky curled toward the thumb.',
    };
  }

  // 8. Thumb + Pinky extended; index/middle/ring curled => Y
  if (thumb.extendedOut && index.curled && middle.curled && ring.curled && pinky.extended) {
    return {
      sign: 'Y',
      isKnown: true,
      heuristicScore: 0.86,
      matchedRule: 'thumb_pinky_y_shape',
      description: 'Thumb and pinky extended outward while middle three fingers stay curled.',
    };
  }

  // 9. Pinky only extended; thumb not extended out => I
  if (!thumb.extendedOut && index.curled && middle.curled && ring.curled && pinky.extended) {
    return {
      sign: 'I',
      isKnown: true,
      heuristicScore: 0.83,
      matchedRule: 'pinky_up_others_curled',
      description: 'Pinky finger straight up while index, middle, ring, and thumb stay closed.',
    };
  }

  // 10. All four fingers curled => A (thumb upright along side) or S (thumb across front)
  if (index.curled && middle.curled && ring.curled && pinky.curled) {
    if (thumb.tuckedAcrossPalm) {
      return {
        sign: 'S',
        isKnown: true,
        heuristicScore: 0.79,
        matchedRule: 'closed_fist_thumb_across',
        description: 'Closed fist with thumb wrapped across the front of curled fingers.',
      };
    }
    if (thumb.uprightBesideFist) {
      return {
        sign: 'A',
        isKnown: true,
        heuristicScore: 0.8,
        matchedRule: 'closed_fist_thumb_upright',
        description: 'Closed fist with thumb resting alongside the index finger.',
      };
    }
  }

  // 11. Curved fingers (not straight, not tight fist) => O (tips meet thumb) or C (open aperture)
  const nonExtendedFour = !index.extended && !middle.extended && !ring.extended && !pinky.extended;
  const atLeastTwoCurved =
    [index.curved, middle.curved, ring.curved, pinky.curved].filter(Boolean).length >= 2;

  if (nonExtendedFour && atLeastTwoCurved) {
    if (thumbToIndexTip < 0.42 && thumbToMiddleTip < 0.48) {
      return {
        sign: 'O',
        isKnown: true,
        heuristicScore: 0.78,
        matchedRule: 'curved_tips_meet_thumb_o',
        description: 'Curved fingertips meet the thumb tip to form an O loop.',
      };
    }
    if (thumbToIndexTip >= 0.45 && thumbToIndexTip <= 1.35) {
      return {
        sign: 'C',
        isKnown: true,
        heuristicScore: 0.76,
        matchedRule: 'curved_aperture_c',
        description: 'Fingers and thumb curve around an open C-shaped gap.',
      };
    }
  }

  return unknownResult('Hand pose did not confidently satisfy any static rule.');
}

/**
 * Simple, transparent rule-based queue formatter demo (NOT AI translation).
 */
export function formatQueueDemo(signs) {
  if (!Array.isArray(signs) || signs.length === 0) {
    return '';
  }

  const phrases = [];
  let letterBuffer = '';

  const flushLetters = () => {
    if (letterBuffer.length > 0) {
      phrases.push(letterBuffer);
      letterBuffer = '';
    }
  };

  for (const token of signs) {
    if (token.length === 1) {
      letterBuffer += token;
    } else {
      flushLetters();
      phrases.push(token.charAt(0) + token.slice(1).toLowerCase());
    }
  }
  flushLetters();

  return `${phrases.join(' ')} (rule-based queue join demo)`;
}
