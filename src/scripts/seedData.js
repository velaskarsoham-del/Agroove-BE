import mongoose from 'mongoose';
import { env } from '../config/env.js';
import User from '../models/User.js';
import Farm from '../models/Farm.js';
import Field from '../models/Field.js';
import Activity from '../models/Activity.js';
import Advisory from '../models/Advisory.js';
import { autoSeedIfEmpty } from '../seeds/autoSeed.js';

const seedData = async () => {
  try {
    if (env.NODE_ENV === 'production') {
      console.error('[Seed] Refusing to wipe and seed demo data in production.');
      process.exit(1);
    }
    console.log('[Seed] Connecting to MongoDB...');
    await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: env.MONGO_URI.startsWith('mongodb+srv://') ? 10000 : 5000,
    });
    console.log(`[Seed] Connected to ${mongoose.connection.host}/${mongoose.connection.name}`);

    // Clear existing collections
    await Promise.all([
      Activity.deleteMany({}),
      Advisory.deleteMany({}),
      Field.deleteMany({}),
      Farm.deleteMany({}),
      User.deleteMany({}),
    ]);
    console.log('[Seed] Cleaned existing collections.');

    await autoSeedIfEmpty();

    const [users, farms, fields, activities, advisories] = await Promise.all([
      User.countDocuments(),
      Farm.countDocuments(),
      Field.countDocuments(),
      Activity.countDocuments(),
      Advisory.countDocuments(),
    ]);

    console.log('\n======================================================');
    console.log('✅ Demo Data Seeded Successfully!');
    console.log('------------------------------------------------------');
    console.log('Database           :', mongoose.connection.name);
    console.log('Users Seeded       :', users);
    console.log('Farms Seeded       :', farms);
    console.log('Fields Seeded      :', fields);
    console.log('Activities Seeded  :', activities);
    console.log('Advisories Seeded  :', advisories);
    console.log('Farmer Credentials : ramesh.farmer@agrove.org / Password123!');
    console.log('Advisor Credentials: sunita.advisor@agrove.org / Password123!');
    console.log('Admin Credentials  : admin@agrove.org / AdminPassword123!');
    console.log('======================================================\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('[Seed Error]', err);
    process.exit(1);
  }
};

seedData();
