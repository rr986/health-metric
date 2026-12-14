const functions = require('firebase-functions/v2/https');
const { requireOwnUser } = require('./utils/callable');
const admin = require('firebase-admin');
const { decrypt } = require('./utils/encryption');

const db = admin.firestore();

const warningInteractions = {
  betablocker: {
    maxHR: 90
  },
  statin: {
    maxChol: 240
  },
  diuretic: {
    maxBP: 140
  }
};

exports.analyzeMedication = functions.onCall(async request => {
  const uid = requireOwnUser(request);
  const { prescriptions } = request.data || {};


  if (!uid || (!Array.isArray(prescriptions) || prescriptions.length > 50 || prescriptions.some(med => typeof med !== 'string' || !med.trim() || med.length > 100))) {
    throw new functions.HttpsError('invalid-argument', 'Missing UID or prescriptions must be an array.');
  }

  const snapshot = await db
    .collection('users')
    .doc(uid)
    .collection('secureHealthEntries')
    .orderBy('createdAt', 'desc')
    .limit(1)
    .get();

  if (snapshot.empty) {
    throw new functions.HttpsError('not-found', 'No vitals found.');
  }

  const doc = snapshot.docs[0].data();
  const decrypted = JSON.parse(decrypt(doc.encrypted, doc.iv));

  const issues = [];

  for (const med of prescriptions) {
    const normMed = med.trim().toLowerCase();
    const limits = warningInteractions[normMed];
    if (!limits) continue;

    if (limits.maxHR && decrypted.thalach > limits.maxHR) {
      issues.push(`${med} may interact with high heart rate (${decrypted.thalach})`);
    }
    if (limits.maxChol && decrypted.chol > limits.maxChol) {
      issues.push(`${med} may be less effective with high cholesterol (${decrypted.chol})`);
    }
    if (limits.maxBP && decrypted.trestbps > limits.maxBP) {
      issues.push(`${med} may require blood pressure control (${decrypted.trestbps})`);
    }
  }

  return {
    issues,
    message: issues.length
      ? "Some illustrative rules matched. These are not validated medication interactions."
      : "No illustrative rules matched. This is not a medication safety assessment."
  };
});
