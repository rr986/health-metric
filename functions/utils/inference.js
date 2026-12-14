const fs = require('node:fs/promises');
const path = require('node:path');
const { getAlgorithm } = require('./modelRegistry');
const { preprocess } = require('./preprocessing');
function createPredictor(loadArtifact = () => fs.readFile(path.join(__dirname, '../models/heart-models.json'), 'utf8')) {
  let artifactPromise;
  return async (method, vitals) => {
    const algorithm = getAlgorithm(method);
    const input = preprocess(vitals);
    if (!artifactPromise) {
      artifactPromise = (async () => {
        const artifact = JSON.parse(await loadArtifact());
        if (artifact.version !== 1 || !artifact.models || !Object.hasOwn(artifact.models, method)) throw new Error('Invalid model artifact.');
        return artifact;
      })().catch(error => { artifactPromise = undefined; throw error; });
    }
    const artifact = await artifactPromise;
    const risk = algorithm.predict(artifact.models[method], input);
    if (!['0', '1'].includes(risk)) throw new Error('Invalid model prediction.');
    return { risk, modelVersion: artifact.version };
  };
}
module.exports = { createPredictor, predict: createPredictor() };
