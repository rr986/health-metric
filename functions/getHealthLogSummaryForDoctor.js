const functions = require('firebase-functions/v2/https');
const { requireOwnUser } = require('./utils/callable');
const admin = require('firebase-admin');
const { decrypt } = require('./utils/encryption');

const db = admin.firestore();

exports.getHealthLogSummaryForDoctor = functions.onCall(async request => {
  try {

    const patientId = requireOwnUser(request, 'patientId');


    if (!patientId) {
      throw new functions.HttpsError('invalid-argument', 'Missing patient ID.');
    }

    const ref = db.collection('users')
      .doc(patientId)
      .collection('secureHealthEntries')
      .orderBy('createdAt', 'desc')
      .limit(10);


    const snapshot = await ref.get();

    if (snapshot.empty) {
      throw new functions.HttpsError('not-found', 'No health data found.');
    }

    const logs = [];

    snapshot.forEach(doc => {
      const entry = doc.data();
      const decrypted = JSON.parse(decrypt(entry.encrypted, entry.iv));
      logs.push({
        ...decrypted,
        createdAt: entry.createdAt?.toDate().toISOString() || null
      });
    });


    return {
      logs,
      summary: `${logs.length} entries returned.`,
    };
  } catch (err) {
    console.error('[DoctorSummary ERROR]', err);
    if (err instanceof functions.HttpsError) throw err;
    throw new functions.HttpsError('internal', 'Could not load health entries.');
  }
});

