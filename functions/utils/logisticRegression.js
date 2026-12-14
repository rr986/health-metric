const { FEATURES, validateDataset } = require('./training');
function trainLogisticRegression(dataset) {
  validateDataset(dataset);
  const weights = Object.fromEntries(FEATURES.map(feature => [feature, 0]));
  let bias = 0;
  for (let epoch = 0; epoch < 1000; epoch++) {
    const gradient = Object.fromEntries(FEATURES.map(feature => [feature, 0]));
    let biasGradient = 0;
    for (const entry of dataset) {
      const z = FEATURES.reduce((sum, feature) => sum + weights[feature] * entry.data[feature], bias);
      const error = 1 / (1 + Math.exp(-z)) - Number(entry.label);
      for (const feature of FEATURES) gradient[feature] += error * entry.data[feature];
      biasGradient += error;
    }
    for (const feature of FEATURES) weights[feature] -= 0.3 * gradient[feature] / dataset.length;
    bias -= 0.3 * biasGradient / dataset.length;
  }
  return { weights, bias };
}
function predictLogisticRegression(model, input) {
  const z = FEATURES.reduce((sum, feature) => sum + model.weights[feature] * input[feature], model.bias);
  return z >= 0 ? '1' : '0';
}
module.exports = { trainLogisticRegression, predictLogisticRegression };
