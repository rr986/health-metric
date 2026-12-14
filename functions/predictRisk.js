const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const { requireOwnUser } = require('./utils/callable');
const { getAlgorithm } = require('./utils/modelRegistry');
const { predict } = require('./utils/inference');
const { decrypt } = require('./utils/encryption');
exports.predictRisk = onCall(async request => {
  const uid = requireOwnUser(request);
  const method = request.data?.method ?? 'naiveBayes';
  try { getAlgorithm(method); }
  catch { throw new HttpsError('invalid-argument', 'Unknown prediction method.'); }
  const snapshot = await admin.firestore().collection('users').doc(uid).collection('secureHealthEntries').orderBy('createdAt', 'desc').limit(1).get();
  if (snapshot.empty) throw new HttpsError('not-found', 'No health data found.');
  const doc = snapshot.docs[0].data();
  const vitals = JSON.parse(decrypt(doc.encrypted, doc.iv));
  return predict(method, vitals);
});
