function normalize(value, min, max) {
  return (value - min) / (max - min);
}

function preprocess(entry) {
  for (const feature of ['trestbps', 'chol', 'thalach']) {
    if (typeof entry?.[feature] !== 'number' || !Number.isFinite(entry[feature]) || entry[feature] <= 0) {
      throw new TypeError(`${feature} must be a positive finite number.`);
    }
  }
  return {
    trestbps: normalize(entry.trestbps, 90, 180),
    chol: normalize(entry.chol, 100, 400),
    thalach: normalize(entry.thalach, 70, 210)
  };
}

module.exports = { preprocess };
