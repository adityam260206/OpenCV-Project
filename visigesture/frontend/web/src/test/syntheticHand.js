/**
 * Helper to synthesize 21 MediaPipe-style normalized landmarks for unit testing
 * geometric rules without requiring a real webcam.
 */
export function buildSyntheticHand({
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

/** Rotates a synthetic hand around the wrist (degrees, image coordinates). */
export function rotateHand(points, degrees) {
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const w = points[0];
  return points.map((p) => ({
    x: w.x + (p.x - w.x) * cos - (p.y - w.y) * sin,
    y: w.y + (p.x - w.x) * sin + (p.y - w.y) * cos,
    z: p.z,
  }));
}

/** Translates every landmark by (dx, dy). */
export function shiftHand(points, dx, dy) {
  return points.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy }));
}
