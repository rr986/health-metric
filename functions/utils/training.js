const FEATURES = ['trestbps', 'chol', 'thalach'];
function validateDataset(dataset) {
  if (!Array.isArray(dataset) || dataset.length < 2 ||
      dataset.some(({ data, label }) => !['0', '1'].includes(String(label)) ||
        FEATURES.some(feature => !Number.isFinite(data?.[feature])))) {
    throw new Error('Training requires finite features and binary labels.');
  }
  if (new Set(dataset.map(entry => String(entry.label))).size !== 2) throw new Error('Training requires both classes.');
}
function randomGenerator(seed = 546) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
module.exports = { FEATURES, validateDataset, randomGenerator };
