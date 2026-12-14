const { FEATURES, validateDataset } = require('./training');
function trainNaiveBayes(dataset) {
  validateDataset(dataset);
  const model = {};
  const labelCounts = {};
  for (const label of ['0', '1']) {
    const rows = dataset.filter(entry => String(entry.label) === label);
    labelCounts[label] = rows.length;
    model[label] = {};
    for (const feature of FEATURES) {
      const mean = rows.reduce((sum, row) => sum + row.data[feature], 0) / rows.length;
      const variance = rows.reduce((sum, row) => sum + (row.data[feature] - mean) ** 2, 0) / rows.length;
      model[label][feature] = { mean, variance: Math.max(variance, 1e-9) };
    }
  }
  return { model, labelCounts };
}
function predictNaiveBayes(model, labelCounts, input) {
  let bestLabel;
  let bestScore = -Infinity;
  const total = Object.values(labelCounts).reduce((sum, count) => sum + count, 0);
  for (const label of Object.keys(model)) {
    let score = Math.log(labelCounts[label] / total);
    for (const feature of FEATURES) {
      const { mean, variance } = model[label][feature];
      score -= 0.5 * (Math.log(2 * Math.PI * variance) + (input[feature] - mean) ** 2 / variance);
    }
    if (score > bestScore) { bestScore = score; bestLabel = label; }
  }
  return bestLabel;
}
module.exports = { trainNaiveBayes, predictNaiveBayes };
