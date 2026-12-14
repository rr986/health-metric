const { HttpsError } = require('firebase-functions/v2/https');
function requireOwnUser(request, field = 'uid') {
  if (!request.auth?.uid) throw new HttpsError('unauthenticated', 'Please sign in.');
  const suppliedId = request.data?.[field];
  if (suppliedId !== undefined && suppliedId !== request.auth.uid) throw new HttpsError('permission-denied', 'You may only access your own entries.');
  return request.auth.uid;
}
module.exports = { requireOwnUser };
