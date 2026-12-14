const crypto = require('crypto');

const algorithm = 'aes-256-cbc';
function getKey() {
  const secret = process.env.ENCRYPTION_SECRET;
  if (!secret || secret.length < 16) throw new Error('Configure ENCRYPTION_SECRET with at least 16 characters.');
  return crypto.scryptSync(secret, 'salt', 32);
}

function encrypt(data) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, getKey(), iv);
  let encrypted = cipher.update(JSON.stringify(data), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return { encrypted, iv: iv.toString('hex') };
}

function decrypt(encryptedData, ivHex) {
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv(algorithm, getKey(), iv);
  let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

module.exports = { encrypt, decrypt };