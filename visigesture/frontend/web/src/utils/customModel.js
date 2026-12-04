/**
 * Trainable sign classifiers that run entirely in the browser with TensorFlow.js.
 *
 *   static   - landmark MLP: 63 normalized landmark features -> sign label (per frame)
 *   sequence - LSTM over 30-frame landmark sequences -> sign label (dynamic signs)
 *
 * Users record their own samples in the Model Lab, so reported accuracy is measured on a
 * held-out split of THEIR recordings - it is not a benchmark across users or conditions.
 * Models and data are stored in IndexedDB and never uploaded.
 */
import { kvDelete, kvGet, kvSet } from './localStore';
import { FEATURE_LENGTH, SEQUENCE_LENGTH, splitDataset } from './landmarkFeatures';

export const MODEL_KINDS = ['static', 'sequence'];
export const MIN_SAMPLES_PER_LABEL = 5;

let tfPromise = null;
function loadTf() {
  // Lazy-load so the ~1 MB TensorFlow.js bundle is only fetched when the Model Lab is used
  tfPromise ??= import('@tensorflow/tfjs');
  return tfPromise;
}

const datasetKey = (kind) => `dataset-${kind}`;
const metaKey = (kind) => `model-meta-${kind}`;
const modelUrl = (kind) => `indexeddb://visigesture-${kind}`;

export async function loadDataset(kind) {
  return (await kvGet(datasetKey(kind))) || [];
}

export async function saveDataset(kind, samples) {
  await kvSet(datasetKey(kind), samples);
}

export function countByLabel(samples) {
  return samples.reduce((acc, s) => ({ ...acc, [s.label]: (acc[s.label] || 0) + 1 }), {});
}

/** Returns a human-readable reason the dataset cannot be trained yet, or null if it can. */
export function datasetProblem(samples) {
  const counts = countByLabel(samples);
  const labels = Object.keys(counts);
  if (labels.length < 2) return 'Record at least two different signs.';
  const short = labels.filter((l) => counts[l] < MIN_SAMPLES_PER_LABEL);
  if (short.length) {
    return `Record at least ${MIN_SAMPLES_PER_LABEL} samples for: ${short.join(', ')}.`;
  }
  return null;
}

function buildModel(tf, kind, numClasses) {
  const model = tf.sequential();
  if (kind === 'static') {
    model.add(tf.layers.dense({ inputShape: [FEATURE_LENGTH], units: 128, activation: 'relu' }));
    model.add(tf.layers.dropout({ rate: 0.2 }));
    model.add(tf.layers.dense({ units: 64, activation: 'relu' }));
  } else {
    model.add(tf.layers.lstm({ inputShape: [SEQUENCE_LENGTH, FEATURE_LENGTH], units: 64 }));
    model.add(tf.layers.dropout({ rate: 0.2 }));
    model.add(tf.layers.dense({ units: 32, activation: 'relu' }));
  }
  model.add(tf.layers.dense({ units: numClasses, activation: 'softmax' }));
  model.compile({ optimizer: tf.train.adam(0.003), loss: 'categoricalCrossentropy', metrics: ['accuracy'] });
  return model;
}

function toTensors(tf, kind, samples, labels) {
  const xs = tf.tensor(samples.map((s) => s.features));
  const ys = tf.oneHot(
    tf.tensor1d(samples.map((s) => labels.indexOf(s.label)), 'int32'),
    labels.length
  );
  return { xs, ys };
}

/**
 * Trains a fresh model, evaluates it on a held-out 20% split and saves it to IndexedDB.
 * onEpoch(epoch, logs) reports progress for the UI.
 */
export async function trainModel(kind, samples, { epochs = 40, onEpoch } = {}) {
  const problem = datasetProblem(samples);
  if (problem) throw new Error(problem);

  const tf = await loadTf();
  const labels = Object.keys(countByLabel(samples)).sort();
  const { training, validation } = splitDataset(samples, 0.2);
  const model = buildModel(tf, kind, labels.length);

  const train = toTensors(tf, kind, training, labels);
  const history = await model.fit(train.xs, train.ys, {
    epochs,
    batchSize: 16,
    shuffle: true,
    callbacks: onEpoch ? { onEpochEnd: (epoch, logs) => onEpoch(epoch, logs) } : undefined,
  });
  train.xs.dispose();
  train.ys.dispose();

  const val = toTensors(tf, kind, validation, labels);
  const predicted = model.predict(val.xs).argMax(-1).dataSync();
  const correct = validation.filter((s, i) => labels[predicted[i]] === s.label).length;
  val.xs.dispose();
  val.ys.dispose();

  const accHistory = history.history.acc || history.history.accuracy || [];
  const meta = {
    kind,
    labels,
    sampleCount: samples.length,
    validationCount: validation.length,
    validationAccuracy: correct / validation.length,
    trainingAccuracy: accHistory[accHistory.length - 1] ?? null,
    trainedAt: new Date().toISOString(),
  };
  await model.save(modelUrl(kind));
  await kvSet(metaKey(kind), meta);
  model.dispose();
  return meta;
}

export async function loadModelMeta(kind) {
  return (await kvGet(metaKey(kind))) || null;
}

/** Loads a saved model and returns { meta, predict(features), dispose() } or null. */
export async function loadCustomModel(kind) {
  const meta = await loadModelMeta(kind);
  if (!meta) return null;
  const tf = await loadTf();
  let model;
  try {
    model = await tf.loadLayersModel(modelUrl(kind));
  } catch {
    return null;
  }
  return {
    meta,
    predict(features) {
      return tf.tidy(() => {
        const input = tf.tensor([features]);
        const probs = model.predict(input).dataSync();
        let best = 0;
        for (let i = 1; i < probs.length; i += 1) if (probs[i] > probs[best]) best = i;
        return { label: meta.labels[best], confidence: probs[best] };
      });
    },
    dispose() {
      model.dispose();
    },
  };
}

export async function deleteCustomModel(kind) {
  const tf = await loadTf();
  try {
    await tf.io.removeModel(modelUrl(kind));
  } catch {
    // already removed
  }
  await kvDelete(metaKey(kind));
}
