/**
 * Seed staff accounts — creates one agent and one admin.
 * Run: node src/seedStaff.js
 * Safe to run multiple times (upserts by email).
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Customer = require('./models/Customer');

const STAFF = [
  {
    name: 'Agent One',
    email: 'agent@swiftparcel.com',
    // password: agent123  (bcrypt, 12 rounds)
    password: '$2a$12$xTJnfoK.xdvwsd4LdB7XBOG92dRliAiy6uSGRtmVwrRxPcK3CzWGe',
    phone: '9000000001',
    role: 'agent',
  },
  {
    name: 'Admin User',
    email: 'admin@swiftparcel.com',
    // password: admin123  (bcrypt, 12 rounds)
    password: '$2a$12$P0cD5sL.9YWHjDWd1yxcTujQtOkwssZ5zRGdCmP1N9MLzrDC/v9OK',
    phone: '9000000002',
    role: 'admin',
  },
];

async function seedStaff() {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) { console.error('MONGO_URI not set in .env'); process.exit(1); }
    await mongoose.connect(uri);
    console.log('Connected to MongoDB Atlas\n');

    for (const staff of STAFF) {
      // Update if email already exists, insert otherwise
      await Customer.findOneAndUpdate(
        { email: staff.email },
        { $set: staff },
        { upsert: true, new: true }
      );
      console.log(`  ✓ ${staff.role.toUpperCase()}  ${staff.email}`);
    }

    console.log('\nStaff accounts ready.');
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await mongoose.disconnect();
  }
}

seedStaff();
