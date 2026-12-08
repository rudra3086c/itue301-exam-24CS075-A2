/**
 * Seed script – populates the hubs collection with sample data.
 * Run: node src/seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Hub = require('./models/Hub');

const HUBS = [
  { name: 'Mumbai Central Hub', city: 'Mumbai',    pincode: '400001', isOperational: true  },
  { name: 'Delhi Gateway Hub',  city: 'Delhi',     pincode: '110001', isOperational: true  },
  { name: 'Chennai South Hub',  city: 'Chennai',   pincode: '600001', isOperational: true  },
  { name: 'Kolkata East Hub',   city: 'Kolkata',   pincode: '700001', isOperational: false }, // non-operational
  { name: 'Bangalore Tech Hub', city: 'Bangalore', pincode: '560001', isOperational: true  },
];

async function seed() {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) { console.error('MONGO_URI not set'); process.exit(1); }
    await mongoose.connect(uri);
    console.log('Connected to MongoDB');

    // Upsert each hub by name so the script is idempotent
    for (const hubData of HUBS) {
      await Hub.findOneAndUpdate(
        { name: hubData.name },
        hubData,
        { upsert: true, new: true, runValidators: true }
      );
      console.log(`  ✓ ${hubData.name} (${hubData.isOperational ? 'operational' : 'NON-OPERATIONAL'})`);
    }

    console.log('\nSeeded 5 hubs (1 non-operational). Done.');
  } catch (err) {
    console.error('Seed error:', err.message);
  } finally {
    await mongoose.disconnect();
  }
}

seed();
