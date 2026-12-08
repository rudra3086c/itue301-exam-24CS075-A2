const { Router } = require('express');
const { listHubs, toggleOperational } = require('../controllers/hubController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = Router();

// GET /api/v1/hubs  — Public
router.get('/', listHubs);

// PATCH /api/v1/hubs/:id  — Agent or Admin
router.patch('/:id', authGuard, authorize('agent', 'admin'), toggleOperational);

module.exports = router;
