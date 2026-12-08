const { Router } = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const Customer = require('../models/Customer');
const Parcel = require('../models/Parcel');

const router = Router();

// All admin routes require authentication + admin role
router.use(authGuard, authorize('admin'));

// GET /api/v1/admin/customers — list all customers
router.get('/customers', async (req, res, next) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: customers.length, customers });
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/admin/parcels — list all parcels
router.get('/parcels', async (req, res, next) => {
  try {
    const parcels = await Parcel.find()
      .sort({ createdAt: -1 })
      .populate('customerId', 'name email')
      .populate('originHubId', 'name city');
    res.status(200).json({ success: true, count: parcels.length, parcels });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/admin/customers/:id/role — promote/demote a user
router.patch('/customers/:id/role', async (req, res, next) => {
  try {
    const { role } = req.body;
    const allowed = ['customer', 'agent', 'admin'];
    if (!role || !allowed.includes(role)) {
      return res.status(400).json({ success: false, message: `role must be one of: ${allowed.join(', ')}` });
    }
    const customer = await Customer.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    );
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' });
    res.status(200).json({ success: true, customer });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
