const fs = require('node:fs');
const csv = require('csv-parser');
const { preprocess } = require('./preprocessing');
const { FEATURES, randomGenerator, validateDataset } = require('./training');
async function loadDataset(filePath) {
  const records = new Map();
  let totalRows = 0;
  let skippedRows = 0;
  let conflictingGroups = 0;
  for await (const row of fs.createReadStream(filePath).pipe(csv())) {
    totalRows++;
    try {
      const data = preprocess(Object.fromEntries(FEATURES.map(feature => [feature, Number(row[feature])])));
      if (!['0', '1'].includes(row.target)) throw new Error('Invalid label.');
      const key = JSON.stringify(data);
      const previous = records.get(key);
      if (previous && previous.label !== row.target && !previous.conflict) conflictingGroups++;
      records.set(key, { data, label: row.target, conflict: previous?.conflict || (previous && previous.label !== row.target) });
    } catch { skippedRows++; }
  }
  const dataset = [...records.values()].filter(row => !row.conflict).map(({ data, label }) => ({ data, label }));
  validateDataset(dataset);
  return { dataset, totalRows, skippedRows, conflictingGroups };
}
function splitDataset(dataset, seed = 546) {
  const random = randomGenerator(seed);
  const train = [], test = [];
  for (const label of ['0', '1']) {
    const rows = dataset.filter(row => row.label === label);
    if (rows.length < 2) throw new Error('Each class requires at least two distinct records.');
    for (let i = rows.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [rows[i], rows[j]] = [rows[j], rows[i]];
    }
    const testCount = Math.max(1, Math.floor(rows.length * 0.2));
    test.push(...rows.slice(0, testCount));
    train.push(...rows.slice(testCount));
  }
  return { train, test };
}
module.exports = { loadDataset, splitDataset };
