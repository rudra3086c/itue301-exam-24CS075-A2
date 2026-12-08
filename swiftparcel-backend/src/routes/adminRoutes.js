const { Router } = require('express');
const { getStats, listCustomers, updateRole } = require('../controllers/adminController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = Router();

// Every admin route requires authentication + the admin role
router.use(authGuard, authorize('admin'));

router.get('/stats', getStats);
router.get('/customers', listCustomers);
router.patch('/customers/:id/role', updateRole);

module.exports = router;
