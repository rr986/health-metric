const { validateDataset, randomGenerator } = require('./training');
const { trainDecisionTree, predictDecisionTree } = require('./decisionTree');
function trainRandomForest(dataset, { seed = 546, trees = 15 } = {}) {
  validateDataset(dataset);
  const random = randomGenerator(seed);
  return { trees: Array.from({ length: trees }, () => {
    const sample = Array.from({ length: dataset.length }, () => dataset[Math.floor(random() * dataset.length)]);
    return trainDecisionTree(sample, { random });
  }) };
}
function predictRandomForest(model, input) {
  const positives = model.trees.filter(tree => predictDecisionTree(tree, input) === '1').length;
  return positives * 2 >= model.trees.length ? '1' : '0';
}
module.exports = { trainRandomForest, predictRandomForest };
