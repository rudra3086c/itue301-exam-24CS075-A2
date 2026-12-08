/**
 * validateParcel – validates POST /api/v1/parcels body.
 * Returns 400 before any database call if validation fails.
 * Checks: destinationCity non-empty, weightKg a positive number,
 * serviceType one of ['standard', 'express'].
 */
function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType } = req.body;
  const errors = [];

  if (!destinationCity || typeof destinationCity !== 'string' || destinationCity.trim().length < 2) {
    errors.push('destinationCity must be a non-empty string (min 2 characters)');
  }

  const weight = Number(weightKg);
  if (weightKg === undefined || weightKg === null || isNaN(weight) || weight <= 0) {
    errors.push('weightKg must be a positive number');
  }

  const allowed = ['standard', 'express'];
  if (serviceType !== undefined && !allowed.includes(serviceType)) {
    errors.push(`serviceType must be one of: ${allowed.join(', ')}`);
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: errors.join('; ') });
  }

  next();
}

module.exports = validateParcel;
