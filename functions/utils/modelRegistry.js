const { trainNaiveBayes, predictNaiveBayes } = require('./naiveBayes');
const { trainLogisticRegression, predictLogisticRegression } = require('./logisticRegression');
const { trainMLP, predictMLP } = require('./mlp');
const { trainRandomForest, predictRandomForest } = require('./randomForest');
const algorithms = {
  naiveBayes: { train: trainNaiveBayes, predict: (model, input) => predictNaiveBayes(model.model, model.labelCounts, input) },
  logisticRegression: { train: trainLogisticRegression, predict: predictLogisticRegression },
  mlp: { train: trainMLP, predict: predictMLP },
  randomForest: { train: trainRandomForest, predict: predictRandomForest },
};
function getAlgorithm(method) {
  if (typeof method !== 'string' || !Object.hasOwn(algorithms, method)) throw new TypeError('Unknown prediction method.');
  return algorithms[method];
}
module.exports = { algorithms, getAlgorithm };
