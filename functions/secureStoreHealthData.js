const { onCall, HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');
const { encrypt } = require('./utils/encryption');
const { preprocess } = require('./utils/preprocessing');
const { requireOwnUser } = require('./utils/callable');
exports.secureStoreHealthData = onCall(async request => {
  const uid = requireOwnUser(request);
  const { trestbps, chol, thalach, glucose } = request.data || {};
  try { preprocess({ trestbps, chol, thalach }); }
  catch (error) { throw new HttpsError('invalid-argument', error.message); }
  if (glucose !== undefined && (typeof glucose !== 'number' || !Number.isFinite(glucose) || glucose <= 0)) throw new HttpsError('invalid-argument', 'Glucose must be a positive finite number.');
  const payload = { trestbps, chol, thalach, ...(glucose === undefined ? {} : { glucose }) };
  const { encrypted, iv } = encrypt(payload);
  await admin.firestore().collection('users').doc(uid).collection('secureHealthEntries').add({ encrypted, iv, createdAt: admin.firestore.FieldValue.serverTimestamp() });
  return { success: true };
});
