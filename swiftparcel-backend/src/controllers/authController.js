const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

/** POST /api/v1/auth/register  — Public */
async function register(req, res, next) {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'name, email and password are required' });
    }

    // Check duplicate email
    const existing = await Customer.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    // role is always 'customer' – ignore any role sent by the client
    const customer = await Customer.create({ name, email, phone, password, role: 'customer' });

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      customer: {
        _id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        role: customer.role,
      },
    });
  } catch (err) {
    next(err);
  }
}

/** POST /api/v1/auth/login  — Public */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'email and password are required' });
    }

    // Explicitly select password (excluded by default via select:false)
    const customer = await Customer.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!customer) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const match = await customer.comparePassword(password);
    if (!match) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: customer._id, role: customer.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
    );

    res.status(200).json({
      success: true,
      token,
      customer: {
        _id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        role: customer.role,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login };
