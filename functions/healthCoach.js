const functions = require('firebase-functions/v2/https');
const { requireOwnUser } = require('./utils/callable');
const admin = require('firebase-admin');
const { decrypt } = require('./utils/encryption');
const { predict } = require('./utils/inference');
const db = admin.firestore();

exports.healthCoachSuggestions = functions.onCall(async request => {

  const uid = requireOwnUser(request);

  if (!uid) {
    throw new functions.HttpsError('invalid-argument', 'Missing UID.');
  }

  const snapshot = await db
    .collection('users')
    .doc(uid)
    .collection('secureHealthEntries')
    .orderBy('createdAt', 'desc')
    .limit(1)
    .get();

  if (snapshot.empty) {
    throw new functions.HttpsError('not-found', 'No health data found.');
  }

  const doc = snapshot.docs[0].data();
  const vitals = JSON.parse(decrypt(doc.encrypted, doc.iv));

  const { risk: baselineRisk } = await predict('naiveBayes', vitals);

  const suggestions = [];
  const testVariants = [
    {
      field: 'trestbps',
      newValue: Math.max(vitals.trestbps - 20, 90),
      label: 'Sample resting blood pressure input reduced by 20'
    },
    {
      field: 'chol',
      newValue: Math.max(vitals.chol - 40, 100),
      label: 'Sample cholesterol input reduced by 40'
    },
    {
      field: 'thalach',
      newValue: Math.min(vitals.thalach + 15, 210),
      label: 'Sample maximum heart rate input increased by 15'
    }
  ];

  for (const variant of testVariants) {
    const trialInput = { ...vitals, [variant.field]: variant.newValue };
    const { risk: simulatedRisk } = await predict('naiveBayes', trialInput);

    if (Number(simulatedRisk) < Number(baselineRisk)) {
      suggestions.push({
        recommendation: variant.label,
        estimatedImpact: `Demo classification changes from ${baselineRisk} → ${simulatedRisk}`
      });
    }
  }

  return {
    baselineRisk,
    suggestions,
    message: suggestions.length
      ? "These hypothetical inputs change the demo classification:"
      : "No demo classification changes detected. This is not a health assessment."
  };
});
