const mongoose = require('mongoose');

/** Charge rule: ₹50 + ₹20 × weightKg; ×1.5 for express; round to nearest rupee */
function calcCharge(weightKg, serviceType) {
  const base = 50 + 20 * weightKg;
  return Math.round(serviceType === 'express' ? base * 1.5 : base);
}

/** Generate a unique tracking ID: SP + 13-digit timestamp + 4 random digits */
function generateTrackingId() {
  const ts = Date.now();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `SP${ts}${rand}`;
}

const parcelSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: [true, 'trackingId is required'],
      unique: true,
      default: generateTrackingId,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'customerId is required'],
    },
    originHubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hub',
      required: [true, 'originHubId is required'],
    },
    destinationCity: {
      type: String,
      required: [true, 'destinationCity is required'],
      trim: true,
      minlength: [2, 'destinationCity must be at least 2 characters'],
    },
    weightKg: {
      type: Number,
      required: [true, 'weightKg is required'],
      min: [0.1, 'weightKg must be at least 0.1 kg'],
      max: [30, 'weightKg cannot exceed 30 kg'],
    },
    serviceType: {
      type: String,
      enum: {
        values: ['standard', 'express'],
        message: 'serviceType must be standard or express',
      },
      default: 'standard',
    },
    charge: {
      type: Number,
      min: [0, 'charge cannot be negative'],
    },
    status: {
      type: String,
      enum: {
        values: ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'],
        message: 'Invalid status value',
      },
      default: 'booked',
    },
  },
  { timestamps: true }
);

// Compound index: list a customer's parcels newest-first efficiently
parcelSchema.index({ customerId: 1, createdAt: -1 });

// Auto-compute charge before saving (server always owns the calculation)
parcelSchema.pre('save', function (next) {
  if (this.isModified('weightKg') || this.isModified('serviceType') || this.isNew) {
    this.charge = calcCharge(this.weightKg, this.serviceType);
  }
  next();
});

module.exports = mongoose.model('Parcel', parcelSchema);
