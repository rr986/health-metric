const { FEATURES, validateDataset, randomGenerator } = require('./training');
const sigmoid = x => 1 / (1 + Math.exp(-Math.max(-50, Math.min(50, x))));
function forward(model, input) {
  const x = FEATURES.map(feature => input[feature]);
  const hidden = model.weights.map((row, j) => Math.tanh(row.reduce((sum, weight, i) => sum + weight * x[i], model.biases[j])));
  return { x, hidden, output: sigmoid(hidden.reduce((sum, value, j) => sum + value * model.outputWeights[j], model.outputBias)) };
}
function trainMLP(dataset, { seed = 546, epochs = 250 } = {}) {
  validateDataset(dataset);
  const random = randomGenerator(seed);
  const model = {
    weights: Array.from({ length: 6 }, () => FEATURES.map(() => random() - 0.5)),
    biases: Array(6).fill(0),
    outputWeights: Array.from({ length: 6 }, () => random() - 0.5),
    outputBias: 0,
  };
  const rows = [...dataset];
  for (let epoch = 0; epoch < epochs; epoch++) {
    for (let i = rows.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [rows[i], rows[j]] = [rows[j], rows[i]];
    }
    for (const row of rows) {
      const { x, hidden, output } = forward(model, row.data);
      const error = output - Number(row.label);
      for (let j = 0; j < hidden.length; j++) {
        const delta = error * model.outputWeights[j] * (1 - hidden[j] ** 2);
        for (let i = 0; i < x.length; i++) model.weights[j][i] -= 0.03 * delta * x[i];
        model.biases[j] -= 0.03 * delta;
        model.outputWeights[j] -= 0.03 * error * hidden[j];
      }
      model.outputBias -= 0.03 * error;
    }
  }
  return model;
}
function predictMLP(model, input) { return forward(model, input).output >= 0.5 ? '1' : '0'; }
module.exports = { trainMLP, predictMLP };
