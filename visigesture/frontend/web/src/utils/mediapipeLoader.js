const HANDS_CDN_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240';
const FACE_MESH_CDN_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4.1633559619';

const loadedScripts = new Map();

function loadScriptOnce(src) {
  if (loadedScripts.has(src)) {
    return loadedScripts.get(src);
  }

  const promise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing && existing.dataset.loaded === 'true') {
      resolve();
      return;
    }

    const script = existing || document.createElement('script');
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';

    script.onload = () => {
      script.dataset.loaded = 'true';
      resolve();
    };
    script.onerror = () => {
      loadedScripts.delete(src);
      reject(new Error(`Failed to load MediaPipe script from ${src}. Check internet access.`));
    };

    if (!existing) {
      document.head.appendChild(script);
    }
  });

  loadedScripts.set(src, promise);
  return promise;
}

export async function createHandsDetector(onResults, { maxNumHands = 2 } = {}) {
  await loadScriptOnce(`${HANDS_CDN_BASE}/hands.js`);
  if (typeof window.Hands !== 'function') {
    throw new Error('MediaPipe Hands constructor was not found after loading CDN script.');
  }

  const hands = new window.Hands({
    locateFile: (file) => `${HANDS_CDN_BASE}/${file}`,
  });

  hands.setOptions({
    maxNumHands,
    modelComplexity: 1,
    minDetectionConfidence: 0.65,
    minTrackingConfidence: 0.6,
  });

  hands.onResults(onResults);
  return hands;
}

export async function createFaceMeshDetector(onResults) {
  await loadScriptOnce(`${FACE_MESH_CDN_BASE}/face_mesh.js`);
  if (typeof window.FaceMesh !== 'function') {
    throw new Error('MediaPipe FaceMesh constructor was not found after loading CDN script.');
  }

  const faceMesh = new window.FaceMesh({
    locateFile: (file) => `${FACE_MESH_CDN_BASE}/${file}`,
  });

  faceMesh.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.6,
  });

  faceMesh.onResults(onResults);
  return faceMesh;
}

export const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

export function drawHandLandmarks(ctx, landmarks, width, height) {
  ctx.save();
  ctx.strokeStyle = '#2dd4bf';
  ctx.lineWidth = 2.5;

  for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
    const a = landmarks[startIdx];
    const b = landmarks[endIdx];
    if (!a || !b) continue;
    ctx.beginPath();
    ctx.moveTo(a.x * width, a.y * height);
    ctx.lineTo(b.x * width, b.y * height);
    ctx.stroke();
  }

  ctx.fillStyle = '#818cf8';
  for (const point of landmarks) {
    ctx.beginPath();
    ctx.arc(point.x * width, point.y * height, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Outer and inner lip landmark indices in MediaPipe Face Mesh (468+ points)
const OUTER_LIP_RING = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185, 61];
const INNER_LIP_RING = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191, 78];

export function drawLipLandmarksAndMetrics(ctx, faceLandmarks, width, height) {
  if (!faceLandmarks || faceLandmarks.length < 400) {
    return null;
  }

  const drawRing = (indices, color) => {
    ctx.beginPath();
    indices.forEach((idx, i) => {
      const p = faceLandmarks[idx];
      if (!p) return;
      if (i === 0) ctx.moveTo(p.x * width, p.y * height);
      else ctx.lineTo(p.x * width, p.y * height);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  };

  ctx.save();
  drawRing(OUTER_LIP_RING, '#2dd4bf');
  drawRing(INNER_LIP_RING, '#818cf8');
  ctx.restore();

  const upperInner = faceLandmarks[13];
  const lowerInner = faceLandmarks[14];
  const leftCorner = faceLandmarks[61];
  const rightCorner = faceLandmarks[291];
  const forehead = faceLandmarks[10];
  const chin = faceLandmarks[152];

  const faceHeight = Math.max(0.05, Math.hypot(forehead.x - chin.x, forehead.y - chin.y));
  const mouthOpen = Math.hypot(upperInner.x - lowerInner.x, upperInner.y - lowerInner.y) / faceHeight;
  const mouthWidth = Math.hypot(leftCorner.x - rightCorner.x, leftCorner.y - rightCorner.y) / faceHeight;
  const ratio = mouthOpen / Math.max(0.05, mouthWidth);

  let visemeHint = 'Closed / Rest (M/B/P shape)';
  if (mouthOpen > 0.14) {
    visemeHint = 'Wide Open Vowel (AA/AH shape)';
  } else if (mouthOpen > 0.06 && ratio > 0.25) {
    visemeHint = 'Rounded / Mid Open (O/OH shape)';
  } else if (mouthWidth > 0.36 && mouthOpen <= 0.08) {
    visemeHint = 'Spread / Smile (EE/I shape)';
  }

  return {
    mouthOpenRatio: Number(mouthOpen.toFixed(3)),
    mouthWidthRatio: Number(mouthWidth.toFixed(3)),
    visemeHint,
  };
}
