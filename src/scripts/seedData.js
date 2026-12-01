import mongoose from 'mongoose';
import { env } from '../config/env.js';
import User from '../models/User.js';
import Farm from '../models/Farm.js';
import Field from '../models/Field.js';

const seedData = async () => {
  try {
    console.log('[Seed] Connecting to MongoDB at:', env.MONGO_URI);
    await mongoose.connect(env.MONGO_URI);
    console.log('[Seed] Connected.');

    // Clear existing data
    await Field.deleteMany({});
    await Farm.deleteMany({});
    await User.deleteMany({});
    console.log('[Seed] Cleaned existing collections.');

    // 1. Create Users
    console.log('[Seed] Creating demo users...');
    const farmerUser = await User.create({
      name: 'Ramesh Patel',
      email: 'ramesh.farmer@agrove.org',
      password: 'Password123!',
      role: 'farmer',
      phone: '+91 98765 43210',
      preferences: { language: 'en', unitSystem: 'metric' },
    });

    const advisorUser = await User.create({
      name: 'Dr. Sunita Sharma',
      email: 'sunita.advisor@agrove.org',
      password: 'Password123!',
      role: 'advisor',
      phone: '+91 98765 43211',
      preferences: { language: 'en', unitSystem: 'metric' },
    });

    const adminUser = await User.create({
      name: 'Agrove Administrator',
      email: 'admin@agrove.org',
      password: 'AdminPassword123!',
      role: 'admin',
      phone: '+91 98765 43212',
      preferences: { language: 'en', unitSystem: 'metric' },
    });

    console.log(`[Seed] Created 3 users: Farmer (${farmerUser.email}), Advisor (${advisorUser.email}), Admin (${adminUser.email})`);

    // 2. Create Farm for Ramesh
    console.log('[Seed] Creating demo farm...');
    const farm = await Farm.create({
      name: 'Green Horizon Valley Farm',
      owner: farmerUser._id,
      location: {
        address: 'Plot 44, Agricultural Corridor',
        city: 'Nashik',
        state: 'Maharashtra',
        country: 'India',
        coordinates: { lat: 19.9975, lng: 73.7898 },
      },
      totalArea: 45.5,
      climateZone: 'Semi-Arid Subtropical',
      description: 'Mixed cropping farm specializing in cereals, pulses, and cash crops.',
    });
    console.log(`[Seed] Created farm: ${farm.name} (${farm._id})`);

    // 3. Create Fields (FR-02)
    console.log('[Seed] Creating demo fields...');
    const fieldsData = [
      {
        name: 'North Acre Plot 1',
        farm: farm._id,
        owner: farmerUser._id,
        area: 12.5,
        mainCrop: 'Wheat',
        soilType: 'Loamy',
        status: 'active',
        irrigationType: 'Sprinkler',
        notes: 'Sown with HD-2967 wheat variety. High organic matter content.',
      },
      {
        name: 'South Acre Plot 2',
        farm: farm._id,
        owner: farmerUser._id,
        area: 8.0,
        mainCrop: 'Rice',
        soilType: 'Clay',
        status: 'active',
        irrigationType: 'Flood',
        notes: 'Basmati paddy plot. Good water retention capacity.',
      },
      {
        name: 'East Ridge Plot 3',
        farm: farm._id,
        owner: farmerUser._id,
        area: 15.2,
        mainCrop: 'Soybean',
        soilType: 'Black Soil',
        status: 'active',
        irrigationType: 'Drip',
        notes: 'Intercropped with pigeon pea in alternate rows.',
      },
      {
        name: 'West Nursery Plot 4',
        farm: farm._id,
        owner: farmerUser._id,
        area: 5.8,
        mainCrop: 'Tomato',
        soilType: 'Loam',
        status: 'preparing',
        irrigationType: 'Drip',
        notes: 'Polyhouse drip installation in progress for hybrid tomatoes.',
      },
      {
        name: 'Old Orchard Fallow Land',
        farm: farm._id,
        owner: farmerUser._id,
        area: 4.0,
        mainCrop: 'Mustard',
        soilType: 'Sandy Loam',
        status: 'fallow',
        irrigationType: 'Rainfed',
        notes: 'Fallow plot currently resting before rabi season seeding.',
      },
    ];

    const fields = await Field.insertMany(fieldsData);
    console.log(`[Seed] Successfully inserted ${fields.length} demo fields.`);

    console.log('\n======================================================');
    console.log('✅ Demo Data Seeded Successfully!');
    console.log('------------------------------------------------------');
    console.log('Farmer Credentials : ramesh.farmer@agrove.org / Password123!');
    console.log('Advisor Credentials: sunita.advisor@agrove.org / Password123!');
    console.log('Admin Credentials  : admin@agrove.org / AdminPassword123!');
    console.log('Farm ID            :', farm._id.toString());
    console.log('Fields Seeded      :', fields.length, 'records');
    console.log('======================================================\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('[Seed Error]', err);
    process.exit(1);
  }
};

seedData();

