const { FEATURES } = require('./training');
function trainDecisionTree(dataset, { maxDepth = 5, minLeaf = 3, random = Math.random } = {}) {
  const majority = rows => rows.filter(row => String(row.label) === '1').length * 2 >= rows.length ? '1' : '0';
  const impurity = rows => {
    const p = rows.filter(row => String(row.label) === '1').length / rows.length;
    return 2 * p * (1 - p);
  };
  function build(rows, depth) {
    const label = majority(rows);
    if (depth >= maxDepth || rows.length < minLeaf * 2 || impurity(rows) === 0) return { label };
    const features = [...FEATURES];
    for (let i = features.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [features[i], features[j]] = [features[j], features[i]];
    }
    let best;
    for (const feature of features.slice(0, 2)) {
      const values = [...new Set(rows.map(row => row.data[feature]))].sort((a, b) => a - b);
      for (let i = 1; i < values.length; i++) {
        const threshold = (values[i - 1] + values[i]) / 2;
        const left = rows.filter(row => row.data[feature] <= threshold);
        const right = rows.filter(row => row.data[feature] > threshold);
        if (left.length < minLeaf || right.length < minLeaf) continue;
        const score = (left.length * impurity(left) + right.length * impurity(right)) / rows.length;
        if (!best || score < best.score) best = { feature, threshold, left, right, score };
      }
    }
    if (!best || best.score >= impurity(rows)) return { label };
    return { feature: best.feature, threshold: best.threshold, left: build(best.left, depth + 1), right: build(best.right, depth + 1) };
  }
  if (!dataset.length) throw new Error('A tree requires training rows.');
  return build(dataset, 0);
}
function predictDecisionTree(tree, input) {
  while (tree.label === undefined) tree = input[tree.feature] <= tree.threshold ? tree.left : tree.right;
  return tree.label;
}
module.exports = { trainDecisionTree, predictDecisionTree };
