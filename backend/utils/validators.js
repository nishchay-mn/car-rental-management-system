const { ApiError } = require('../middleware/errorHandler');

function isValidEmail(email) {
  return typeof email === 'string' && /^\S+@\S+\.\S+$/.test(email.trim());
}

function validatePasswordStrength(password) {
  if (typeof password !== 'string' || password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long.');
  }
}

function sanitizeString(value, fallback = '') {
  if (typeof value !== 'string') return fallback;
  return value.trim();
}

function parsePositiveNumber(value, fieldName) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw new ApiError(400, `${fieldName} must be a positive number.`);
  }
  return num;
}

module.exports = {
  isValidEmail,
  validatePasswordStrength,
  sanitizeString,
  parsePositiveNumber,
};
