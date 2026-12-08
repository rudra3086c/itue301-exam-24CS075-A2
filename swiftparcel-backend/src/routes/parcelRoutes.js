const { Router } = require('express');
const {
  bookParcel,
  getMyParcels,
  getAllParcels,
  cancelParcel,
  updateStatus,
} = require('../controllers/parcelController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');

const router = Router();

// All parcel routes require authentication
router.use(authGuard);

// POST /api/v1/parcels  — Customer
router.post('/', authorize('customer'), validateParcel, bookParcel);

// GET /api/v1/parcels/my  — Customer (must come before /:id routes)
router.get('/my', authorize('customer'), getMyParcels);

// GET /api/v1/parcels  — Agent: list all
router.get('/', authorize('agent', 'admin'), getAllParcels);

// PATCH /api/v1/parcels/:id/cancel  — Owner (customer)
router.patch('/:id/cancel', authorize('customer'), cancelParcel);

// PATCH /api/v1/parcels/:id/status  — Agent
router.patch('/:id/status', authorize('agent'), updateStatus);

module.exports = router;
