const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { algorithms } = require('../utils/modelRegistry');
const { loadDataset, splitDataset } = require('../utils/dataset');
async function main() {
  const datasetPath = path.join(__dirname, '../data/heart.csv');
  const { dataset, ...sourceCounts } = await loadDataset(datasetPath);
  const { train, test } = splitDataset(dataset);
  const models = {}, metrics = {};
  const majority = train.filter(row => row.label === '1').length * 2 >= train.length ? '1' : '0';
  for (const [name, algorithm] of Object.entries(algorithms)) {
    const model = algorithm.train(train);
    const confusion = { truePositive: 0, trueNegative: 0, falsePositive: 0, falseNegative: 0 };
    for (const row of test) {
      const prediction = algorithm.predict(model, row.data);
      confusion[prediction === '1' ? (row.label === '1' ? 'truePositive' : 'falsePositive') : (row.label === '0' ? 'trueNegative' : 'falseNegative')]++;
    }
    metrics[name] = { accuracy: (confusion.truePositive + confusion.trueNegative) / test.length, ...confusion };
    models[name] = model;
  }
  const datasetSha256 = crypto.createHash('sha256').update(await fs.readFile(datasetPath)).digest('hex');
  const evaluation = {
    seed: 546, datasetSha256, ...sourceCounts, uniqueRows: dataset.length,
    trainingRows: train.length, testRows: test.length,
    majorityBaselineAccuracy: test.filter(row => row.label === majority).length / test.length,
    metrics,
    limitations: 'Educational classifier with three features. Exact duplicate feature groups are deduplicated; conflicting groups are excluded. Patient identifiers are unavailable, so patient-level independence cannot be established. Labels are dataset classes, not calibrated clinical risk.',
  };
  const output = path.join(__dirname, '../models');
  await fs.mkdir(output, { recursive: true });
  await fs.writeFile(path.join(output, 'heart-models.json'), JSON.stringify({ version: 1, datasetSha256, models }, null, 2) + '\n');
  await fs.writeFile(path.join(output, 'evaluation.json'), JSON.stringify(evaluation, null, 2) + '\n');
  console.log(JSON.stringify(evaluation, null, 2));
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
