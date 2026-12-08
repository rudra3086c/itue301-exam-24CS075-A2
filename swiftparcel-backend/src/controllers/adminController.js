const Customer = require('../models/Customer');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');

const ROLES = ['customer', 'agent', 'admin'];
const PARCEL_STATUSES = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

/** Shape a customer document without exposing the password hash */
function publicCustomer(customer) {
  return {
    _id: customer._id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    role: customer.role,
    createdAt: customer.createdAt,
  };
}

/** GET /api/v1/admin/stats �?" Admin */
async function getStats(req, res, next) {
  try {
    const [customers, agents, admins, hubs, operationalHubs, parcels, ...statusCounts] =
      await Promise.all([
        Customer.countDocuments({ role: 'customer' }),
        Customer.countDocuments({ role: 'agent' }),
        Customer.countDocuments({ role: 'admin' }),
        Hub.countDocuments(),
        Hub.countDocuments({ isOperational: true }),
        Parcel.countDocuments(),
        ...PARCEL_STATUSES.map((status) => Parcel.countDocuments({ status })),
      ]);

    const byStatus = {};
    PARCEL_STATUSES.forEach((status, i) => {
      byStatus[status] = statusCounts[i];
    });

    res.status(200).json({
      success: true,
      stats: {
        users: { customers, agents, admins, total: customers + agents + admins },
        hubs: { total: hubs, operational: operationalHubs, nonOperational: hubs - operationalHubs },
        parcels: { total: parcels, byStatus },
      },
    });
  } catch (err) {
    next(err);
  }
}

/** GET /api/v1/admin/customers �?" Admin */
async function listCustomers(req, res, next) {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: customers.length,
      customers: customers.map(publicCustomer),
    });
  } catch (err) {
    next(err);
  }
}

/** PATCH /api/v1/admin/customers/:id/role �?" Admin */
async function updateRole(req, res, next) {
  try {
    const { role } = req.body;

    if (!ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `role must be one of: ${ROLES.join(', ')}`,
      });
    }

    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    if (customer._id.toString() === req.user.id && role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'You cannot change your own admin role',
      });
    }

    customer.role = role;
    await customer.save();

    res.status(200).json({ success: true, customer: publicCustomer(customer) });
  } catch (err) {
    next(err);
  }
}

module.exports = { getStats, listCustomers, updateRole };
