const { test } = require('node:test');
const assert = require('node:assert/strict');
const { algorithms } = require('../utils/modelRegistry');
const { preprocess } = require('../utils/preprocessing');
const { createPredictor } = require('../utils/inference');
const { splitDataset } = require('../utils/dataset');
const { requireOwnUser } = require('../utils/callable');
const synthetic = Array.from({ length: 80 }, (_, i) => {
  const value = i / 80;
  return { data: { trestbps: value, chol: value, thalach: 1 - value }, label: value < 0.5 ? '0' : '1' };
});
for (const [name, algorithm] of Object.entries(algorithms)) {
  test(`${name} learns from labels instead of fixed rules`, () => {
    const model = algorithm.train(synthetic);
    const inverted = algorithm.train(synthetic.map(row => ({ ...row, label: row.label === '0' ? '1' : '0' })));
    const low = { trestbps: 0.1, chol: 0.1, thalach: 0.9 };
    const high = { trestbps: 0.9, chol: 0.9, thalach: 0.1 };
    assert.equal(algorithm.predict(model, low), '0'); assert.equal(algorithm.predict(model, high), '1');
    assert.equal(algorithm.predict(inverted, low), '1'); assert.equal(algorithm.predict(inverted, high), '0');
    assert.deepEqual(algorithm.train(synthetic), model);
  });
}
test('invalid vitals cannot silently become NaN', () => {
  for (const value of [null, undefined, NaN, Infinity, '120', 0, -1]) assert.throws(() => preprocess({ trestbps: value, chol: 200, thalach: 150 }));
});
test('stratified split is deterministic and has no overlapping records', () => {
  const split = splitDataset(synthetic);
  assert.deepEqual(split, splitDataset(synthetic));
  const keys = new Set(split.train.map(row => JSON.stringify(row.data)));
  assert.ok(split.test.every(row => !keys.has(JSON.stringify(row.data))));
  assert.equal(new Set(split.train.map(row => row.label)).size, 2);
  assert.equal(new Set(split.test.map(row => row.label)).size, 2);
});
test('inference loads a saved artifact once across simultaneous calls', async () => {
  const model = algorithms.naiveBayes.train(synthetic);
  let reads = 0;
  const predict = createPredictor(async () => { reads++; return JSON.stringify({ version: 1, models: { naiveBayes: model } }); });
  const vitals = { trestbps: 120, chol: 220, thalach: 150 };
  const results = await Promise.all([predict('naiveBayes', vitals), predict('naiveBayes', vitals)]);
  assert.equal(reads, 1); assert.deepEqual(results[0], results[1]);
  await assert.rejects(predict('__proto__', vitals));
});
test('a failed artifact load can recover on the next request', async () => {
  let reads = 0;
  const predict = createPredictor(async () => {
    if (++reads === 1) throw new Error('missing file');
    return JSON.stringify({ version: 1, models: { naiveBayes: algorithms.naiveBayes.train(synthetic) } });
  });
  const vitals = { trestbps: 120, chol: 220, thalach: 150 };
  await assert.rejects(predict('naiveBayes', vitals));
  assert.ok(['0', '1'].includes((await predict('naiveBayes', vitals)).risk));
});
test('callables require authentication and reject other users before database access', () => {
  assert.throws(() => requireOwnUser({ data: { uid: 'a' } }), error => error.code === 'unauthenticated');
  assert.throws(() => requireOwnUser({ auth: { uid: 'a' }, data: { uid: 'b' } }), error => error.code === 'permission-denied');
  assert.throws(() => requireOwnUser({ auth: { uid: 'a' }, data: { patientId: 'b' } }, 'patientId'), error => error.code === 'permission-denied');
  assert.equal(requireOwnUser({ auth: { uid: 'a' }, data: {} }), 'a');
});
test('encryption requires a configured secret and round trips records', () => {
  const { encrypt, decrypt } = require('../utils/encryption');
  const saved = process.env.ENCRYPTION_SECRET;
  try {
    delete process.env.ENCRYPTION_SECRET;
    assert.throws(() => encrypt({ trestbps: 120 }));
    process.env.ENCRYPTION_SECRET = 'synthetic-test-secret-only';
    const value = { trestbps: 120, chol: 220, thalach: 150 };
    const encrypted = encrypt(value);
    assert.deepEqual(JSON.parse(decrypt(encrypted.encrypted, encrypted.iv)), value);
  } finally { if (saved === undefined) delete process.env.ENCRYPTION_SECRET; else process.env.ENCRYPTION_SECRET = saved; }
});
test('published callable handlers enforce authentication and validate payloads', async () => {
  const endpoints = require('../index');
  for (const name of ['predictRisk', 'secureStoreHealthData', 'analyzeMedication', 'healthCoachSuggestions', 'getHealthLogSummaryForDoctor']) {
    await assert.rejects(endpoints[name].run({ data: {}, auth: undefined }), error => error.code === 'unauthenticated');
    const idField = name === 'getHealthLogSummaryForDoctor' ? 'patientId' : 'uid';
    await assert.rejects(endpoints[name].run({ data: { [idField]: 'other' }, auth: { uid: 'self' } }), error => error.code === 'permission-denied');
  }
  await assert.rejects(endpoints.predictRisk.run({ data: { method: '__proto__' }, auth: { uid: 'self' } }), error => error.code === 'invalid-argument');
  await assert.rejects(endpoints.secureStoreHealthData.run({ data: { trestbps: '120' }, auth: { uid: 'self' } }), error => error.code === 'invalid-argument');
});
