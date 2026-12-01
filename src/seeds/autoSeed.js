import User from '../models/User.js';
import Farm from '../models/Farm.js';
import Field from '../models/Field.js';
import Activity from '../models/Activity.js';
import Advisory from '../models/Advisory.js';

export const autoSeedIfEmpty = async () => {
  try {
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      return;
    }

    console.log('[AutoSeed] Database is empty. Populating demo users, farm, fields, activities & advisories...');

    // 1. Create Demo Users
    const farmer = await User.create({
      name: 'Ramesh Patel',
      email: 'ramesh.farmer@agrove.org',
      password: 'Password123!',
      role: 'farmer',
      phone: '+91 98765 43210',
      preferences: { language: 'en', unitSystem: 'metric' },
    });

    const advisor = await User.create({
      name: 'Dr. Sunita Sharma',
      email: 'sunita.advisor@agrove.org',
      password: 'Password123!',
      role: 'advisor',
      phone: '+91 98765 43211',
      preferences: { language: 'en', unitSystem: 'metric' },
    });

    const admin = await User.create({
      name: 'Agrove Administrator',
      email: 'admin@agrove.org',
      password: 'AdminPassword123!',
      role: 'admin',
      phone: '+91 98765 43212',
      preferences: { language: 'en', unitSystem: 'metric' },
    });

    // 2. Create Demo Farm
    const farm = await Farm.create({
      name: 'Green Horizon Valley Farm',
      owner: farmer._id,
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

    // 3. Create Demo Fields
    const [fieldWheat, fieldRice, fieldSoybean, fieldTomato] = await Field.insertMany([
      {
        name: 'North Acre Plot 1',
        farm: farm._id,
        owner: farmer._id,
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
        owner: farmer._id,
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
        owner: farmer._id,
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
        owner: farmer._id,
        area: 5.8,
        mainCrop: 'Tomato',
        soilType: 'Alluvial Soil',
        status: 'preparing',
        irrigationType: 'Drip',
        notes: 'Polyhouse drip installation in progress for hybrid tomatoes.',
      },
    ]);

    // 4. Create Demo Activities
    await Activity.create([
      {
        fieldId: fieldWheat._id,
        userId: farmer._id,
        activityType: 'sowing',
        date: new Date('2026-09-01T08:30:00Z'),
        notes: 'Line sowing performed with seed drill after single deep harrowing.',
        details: { seedVariety: 'HD-2967 High Yield', seedQuantityKg: 140 },
      },
      {
        fieldId: fieldWheat._id,
        userId: farmer._id,
        activityType: 'irrigation',
        date: new Date('2026-09-08T06:00:00Z'),
        notes: 'First crown root initiation stage (CRI) sprinkler irrigation completed.',
        details: { irrigationMethod: 'sprinkler', durationMinutes: 240, waterVolumeLiters: 48000 },
      },
      {
        fieldId: fieldWheat._id,
        userId: farmer._id,
        activityType: 'fertiliser',
        date: new Date('2026-09-15T09:15:00Z'),
        notes: 'Top dressing with Urea split dose prior to rain forecast.',
        details: { fertiliserName: 'Urea', npkRatio: '46-0-0', fertiliserQuantity: 180, fertiliserQuantityUnit: 'kg' },
      },
      {
        fieldId: fieldWheat._id,
        userId: farmer._id,
        activityType: 'harvest',
        date: new Date('2026-09-28T14:00:00Z'),
        notes: 'Combine harvested under clear sky; grain moisture tested at 11.5%.',
        details: { yieldQuantity: 42500, yieldUnit: 'kg', qualityGrade: 'Grade A' },
      },
      {
        fieldId: fieldRice._id,
        userId: farmer._id,
        activityType: 'sowing',
        date: new Date('2026-08-20T07:00:00Z'),
        notes: 'Puddled field transplanting of 24-day nursery seedlings.',
        details: { seedVariety: 'Pusa Basmati 1121', seedQuantityKg: 110 },
      },
      {
        fieldId: fieldRice._id,
        userId: farmer._id,
        activityType: 'harvest',
        date: new Date('2026-09-29T11:00:00Z'),
        notes: 'Hand harvested panicles at peak golden ripeness.',
        details: { yieldQuantity: 28000, yieldUnit: 'kg', qualityGrade: 'Premium' },
      },
      {
        fieldId: fieldSoybean._id,
        userId: farmer._id,
        activityType: 'pesticide',
        date: new Date('2026-09-10T16:30:00Z'),
        notes: 'Preventive neem oil spray against early pod borer.',
        details: { pesticideName: 'Neem Extract 1500ppm', targetPest: 'Pod Borer', pesticideDosage: 2.5, pesticideDosageUnit: 'liters/ha' },
      },
      {
        fieldId: fieldTomato._id,
        userId: farmer._id,
        activityType: 'irrigation',
        date: new Date('2026-09-18T06:30:00Z'),
        notes: 'Drip fertigation cycle completed for hybrid tomato nursery.',
        details: { irrigationMethod: 'drip', durationMinutes: 90, waterVolumeLiters: 12000 },
      },
    ]);

    // 5. Create Demo Advisory Articles
    await Advisory.create([
      {
        title: 'Precision Nitrogen Scheduling in Loamy Soil for Maximum Wheat Yield',
        category: 'fertiliser_tips',
        cropTypes: ['Wheat'],
        soilTypes: ['Loamy', 'Black Soil'],
        summary: 'Learn the split-dose schedule for Nitrogen to prevent lodging and maximize grain filling in wheat.',
        content: 'Split nitrogen across basal (20%), crown root initiation at 21-25 DAS (50%), and booting stage at 60-65 DAS (30%) for optimal uptake and grain weight.',
        images: [{ url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&auto=format&fit=crop', caption: 'Wheat field at booting stage' }],
        severityLevel: 'info',
        authorId: advisor._id,
        isPublished: true,
        tags: ['wheat', 'loamy', 'nitrogen', 'fertiliser'],
      },
      {
        title: 'Crown Root Initiation & Flowering Stage Irrigation for Wheat',
        category: 'crop_care',
        cropTypes: ['Wheat'],
        soilTypes: ['Loamy', 'Black Soil', 'Alluvial Soil'],
        summary: 'Timely irrigation at CRI (21 days) and flowering stages prevents moisture stress and boosts spikelet fertility.',
        content: 'Avoid waterlogging in black or loamy soils. Schedule sprinkler or furrow cycles at CRI, tillering, jointing, flowering, and dough stages.',
        images: [],
        severityLevel: 'advisory',
        authorId: advisor._id,
        isPublished: true,
        tags: ['wheat', 'irrigation'],
      },
      {
        title: 'Water Management & Aeration Cycles in Heavy Clay Soils for Paddy Rice',
        category: 'crop_care',
        cropTypes: ['Rice'],
        soilTypes: ['Clay', 'Alluvial'],
        summary: 'Clay soils exhibit high water retention. Master Alternate Wetting and Drying (AWD) cycles to prevent root asphyxiation.',
        content: 'Maintain a 3-5 cm water layer in early stages, allow natural recession before reflooding, and introduce a 3-day aeration cycle at mid-tillering.',
        images: [{ url: 'https://images.unsplash.com/photo-1530507629858-e4977d30e9e0?w=800&auto=format&fit=crop', caption: 'Paddy terrace in heavy clay' }],
        severityLevel: 'advisory',
        authorId: advisor._id,
        isPublished: true,
        tags: ['rice', 'clay', 'irrigation', 'awd'],
      },
      {
        title: 'Pod Borer & Moisture Balance in Black Soil Soybean Cultivation',
        category: 'pest_indicator',
        cropTypes: ['Soybean'],
        soilTypes: ['Black Soil', 'Clay Loam'],
        summary: 'Monitor flower-to-pod transition closely and ensure ridge drainage in deep black soils during heavy rains.',
        content: 'Install pheromone traps at 5 traps/ha and spray Neem extract 1500ppm at early larval emergence. Keep furrows clear to avoid root rot.',
        images: [],
        severityLevel: 'warning',
        authorId: advisor._id,
        isPublished: true,
        tags: ['soybean', 'black-soil', 'pest-control'],
      },
      {
        title: 'Drip Fertigation & Calcium Management for Hybrid Tomatoes',
        category: 'fertiliser_tips',
        cropTypes: ['Tomato'],
        soilTypes: ['Alluvial Soil', 'Loam', 'Loamy', 'Red Soil'],
        summary: 'Prevent blossom-end rot in tomatoes with consistent drip moisture and balanced calcium-potassium nutrition.',
        content: 'Maintain uniform soil moisture via daily short drip pulses. Supplement calcium nitrate during early fruiting and stake plants at 30 days.',
        images: [],
        severityLevel: 'advisory',
        authorId: advisor._id,
        isPublished: true,
        tags: ['tomato', 'alluvial', 'drip', 'calcium'],
      },
      {
        title: 'Building Soil Organic Matter (SOM) & Moisture Retention Across Soil Types',
        category: 'general',
        cropTypes: [],
        soilTypes: [],
        summary: 'Universal strategies for increasing soil carbon, beneficial microbial biomass, and moisture retention.',
        content: 'Incorporate cover cropping with legumes, minimal conservation tillage, diverse crop rotations, and well-rotted compost additions.',
        images: [{ url: 'https://images.unsplash.com/photo-1592417817098-8f3d691a4574?w=800&auto=format&fit=crop', caption: 'Organic humus-rich soil' }],
        severityLevel: 'info',
        authorId: admin._id,
        isPublished: true,
        tags: ['soil-health', 'organic-carbon', 'regenerative-agriculture'],
      },
    ]);

    console.log('[AutoSeed] Demo data populated! Farmer login: ramesh.farmer@agrove.org / Password123!');
  } catch (error) {
    console.error(`[AutoSeed] Error during auto-seed: ${error.message}`);
  }
};
