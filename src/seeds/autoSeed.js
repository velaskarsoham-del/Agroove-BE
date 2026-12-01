import User from '../models/User.js';
import Farm from '../models/Farm.js';
import Field from '../models/Field.js';
import Activity from '../models/Activity.js';
import Advisory from '../models/Advisory.js';

export const autoSeedIfEmpty = async () => {
  try {
    if (process.env.NODE_ENV === 'production') {
      return;
    }
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      return;
    }

    console.log('[AutoSeed] Database is empty. Populating demo users, farm, fields, activities & advisories...');

    // 1. Create Demo Users (dev/test only)
    const farmer = await User.create({
      name: 'Ramesh Patel',
      email: 'ramesh.farmer@agrove.org',
      password: 'Password123!',
      role: 'farmer',
      phone: '+91 98765 43210',
      preferences: { language: 'en', unitSystem: 'metric' },
    });

    const secondFarmer = await User.create({
      name: 'Priya Nair',
      email: 'priya.farmer@agrove.org',
      password: 'Password123!',
      role: 'farmer',
      phone: '+91 98765 43219',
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

    const secondFarm = await Farm.create({
      name: 'Deccan Crest Farm',
      owner: secondFarmer._id,
      location: {
        address: 'Plot 12, Sahyadri Ridge',
        city: 'Pune',
        state: 'Maharashtra',
        country: 'India',
        coordinates: { lat: 18.5204, lng: 73.8567 },
      },
      totalArea: 14.0,
      climateZone: 'Semi-Arid Subtropical',
      description: 'Irrigated horticultural holding.',
    });

    const secondField = await Field.create({
      name: 'Priya Terrace Plot',
      farm: secondFarm._id,
      owner: secondFarmer._id,
      area: 4.0,
      mainCrop: 'Maize',
      soilType: 'Red Soil',
      status: 'active',
      irrigationType: 'Drip',
      notes: 'Secondary farmer field for multi-tenant isolation checks.',
    });

    await Activity.create({
      fieldId: secondField._id,
      userId: secondFarmer._id,
      activityType: 'sowing',
      date: new Date('2026-09-05T07:30:00Z'),
      notes: 'Hybrid maize sowing completed.',
      details: { seedVariety: 'DHM-117', seedQuantityKg: 65 },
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
        details: { yieldQuantity: 42.5, yieldUnit: 'tonnes', qualityGrade: 'Grade A' },
      },
      {
        fieldId: fieldWheat._id,
        userId: farmer._id,
        activityType: 'harvest',
        date: new Date('2026-10-03T15:00:00Z'),
        notes: 'Late border strip harvested separately.',
        details: { yieldQuantity: 500, yieldUnit: 'kg', qualityGrade: 'Standard' },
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
        details: { yieldQuantity: 280, yieldUnit: 'quintals', qualityGrade: 'Premium' },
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
      // Additional seasonal activities across Rabi 2025-26 and Kharif 2026 (~40 total)
      ...[
        ['fieldWheat', 'sowing', '2025-11-12T08:00:00Z', 'Rabi season wheat sowing with basal DAP.', { seedVariety: 'HD-2967', seedQuantityKg: 135 }],
        ['fieldWheat', 'irrigation', '2025-12-03T06:30:00Z', 'Rabi CRI stage irrigation across north plot.', { irrigationMethod: 'sprinkler', durationMinutes: 200, waterVolumeLiters: 42000 }],
        ['fieldWheat', 'fertiliser', '2025-12-20T09:00:00Z', 'Urea first split top dressing.', { fertiliserName: 'Urea', npkRatio: '46-0-0', fertiliserQuantity: 150, fertiliserQuantityUnit: 'kg' }],
        ['fieldWheat', 'irrigation', '2026-01-11T06:30:00Z', 'Tillering stage sprinkler cycle.', { irrigationMethod: 'sprinkler', durationMinutes: 180, waterVolumeLiters: 38000 }],
        ['fieldWheat', 'pesticide', '2026-01-28T16:00:00Z', 'Yellow rust preventive foliar spray.', { pesticideName: 'Propiconazole', targetPest: 'Yellow Rust', pesticideDosage: 0.5, pesticideDosageUnit: 'liters/ha' }],
        ['fieldWheat', 'irrigation', '2026-02-14T06:30:00Z', 'Flowering stage moisture maintenance.', { irrigationMethod: 'sprinkler', durationMinutes: 190, waterVolumeLiters: 40000 }],
        ['fieldWheat', 'harvest', '2026-03-22T14:00:00Z', 'Rabi winter wheat harvest completed.', { yieldQuantity: 38, yieldUnit: 'tonnes', qualityGrade: 'Grade A' }],
        ['fieldTomato', 'sowing', '2025-11-18T07:30:00Z', 'Winter hybrid tomato transplanting into raised beds.', { seedVariety: 'Arka Rakshak', seedQuantityKg: 1.5 }],
        ['fieldTomato', 'irrigation', '2025-12-05T07:00:00Z', 'Morning drip cycle in polyhouse nursery.', { irrigationMethod: 'drip', durationMinutes: 60, waterVolumeLiters: 9000 }],
        ['fieldTomato', 'fertiliser', '2025-12-22T08:30:00Z', 'Calcium nitrate fertigation boost.', { fertiliserName: 'Calcium Nitrate', fertiliserQuantity: 45, fertiliserQuantityUnit: 'kg' }],
        ['fieldTomato', 'pesticide', '2026-01-15T17:00:00Z', 'Whitefly yellow sticky trap & neem spray.', { pesticideName: 'Neem Oil', targetPest: 'Whitefly', pesticideDosage: 2, pesticideDosageUnit: 'liters/ha' }],
        ['fieldTomato', 'irrigation', '2026-02-02T07:00:00Z', 'Fruit set stage drip schedule.', { irrigationMethod: 'drip', durationMinutes: 75, waterVolumeLiters: 11000 }],
        ['fieldTomato', 'harvest', '2026-02-26T10:00:00Z', 'First winter tomato picking.', { yieldQuantity: 60, yieldUnit: 'bags', qualityGrade: 'Grade A' }],
        ['fieldTomato', 'harvest', '2026-03-14T10:30:00Z', 'Second winter tomato picking.', { yieldQuantity: 45, yieldUnit: 'quintals', qualityGrade: 'Premium' }],
        ['fieldRice', 'irrigation', '2026-06-22T06:00:00Z', 'Pre-puddling field saturation flooding.', { irrigationMethod: 'flood', durationMinutes: 300, waterVolumeLiters: 95000 }],
        ['fieldRice', 'sowing', '2026-06-28T07:30:00Z', 'Kharif nursery bed preparation and sowing.', { seedVariety: 'Pusa Basmati', seedQuantityKg: 95 }],
        ['fieldRice', 'fertiliser', '2026-07-16T08:00:00Z', 'Basal zinc sulphate and potash application.', { fertiliserName: 'MOP + ZnSO4', fertiliserQuantity: 120, fertiliserQuantityUnit: 'kg' }],
        ['fieldRice', 'irrigation', '2026-07-29T06:30:00Z', 'AWD intermittent wetting cycle.', { irrigationMethod: 'flood', durationMinutes: 210, waterVolumeLiters: 64000 }],
        ['fieldRice', 'pesticide', '2026-08-12T16:15:00Z', 'Stem borer monitoring and bio-pesticide spray.', { pesticideName: 'Bacillus thuringiensis', targetPest: 'Stem Borer', pesticideDosage: 1.5, pesticideDosageUnit: 'kg/ha' }],
        ['fieldRice', 'fertiliser', '2026-09-04T09:00:00Z', 'Panicle initiation nitrogen dose.', { fertiliserName: 'Urea', npkRatio: '46-0-0', fertiliserQuantity: 110, fertiliserQuantityUnit: 'kg' }],
        ['fieldRice', 'irrigation', '2026-09-12T06:30:00Z', 'Grain filling water depth check.', { irrigationMethod: 'flood', durationMinutes: 180, waterVolumeLiters: 52000 }],
        ['fieldSoybean', 'sowing', '2026-06-20T08:00:00Z', 'Onset of monsoon ridge-furrow soybean sowing.', { seedVariety: 'JS-335', seedQuantityKg: 120 }],
        ['fieldSoybean', 'irrigation', '2026-07-08T07:00:00Z', 'Supplemental drip during dry monsoon break.', { irrigationMethod: 'drip', durationMinutes: 120, waterVolumeLiters: 22000 }],
        ['fieldSoybean', 'fertiliser', '2026-07-24T08:45:00Z', 'Rhizobium + SSP starter application.', { fertiliserName: 'SSP', fertiliserQuantity: 200, fertiliserQuantityUnit: 'kg' }],
        ['fieldSoybean', 'pesticide', '2026-08-18T16:30:00Z', 'Girdle beetle preventive treatment.', { pesticideName: 'Neem Oil', targetPest: 'Girdle Beetle', pesticideDosage: 2.0, pesticideDosageUnit: 'liters/ha' }],
        ['fieldSoybean', 'irrigation', '2026-08-29T07:00:00Z', 'Pod development drip cycle.', { irrigationMethod: 'drip', durationMinutes: 110, waterVolumeLiters: 20000 }],
        ['fieldSoybean', 'harvest', '2026-10-08T13:00:00Z', 'Soybean mechanical threshing.', { yieldQuantity: 185, yieldUnit: 'quintals', qualityGrade: 'Grade A' }],
        ['fieldWheat', 'irrigation', '2026-07-02T06:00:00Z', 'Summer cover crop moisture irrigation.', { irrigationMethod: 'sprinkler', durationMinutes: 140, waterVolumeLiters: 30000 }],
        ['fieldWheat', 'fertiliser', '2026-08-03T08:00:00Z', 'Compost incorporation into north plot.', { fertiliserName: 'Farmyard Manure', fertiliserQuantity: 1500, fertiliserQuantityUnit: 'kg' }],
        ['fieldTomato', 'sowing', '2026-07-12T08:00:00Z', 'Monsoon hybrid tomato nursery sowing.', { seedVariety: 'Namdhari NS-585', seedQuantityKg: 1.2 }],
        ['fieldTomato', 'fertiliser', '2026-08-15T09:00:00Z', 'NPK 19:19:19 soluble drip feed.', { fertiliserName: 'NPK 19:19:19', npkRatio: '19-19-19', fertiliserQuantity: 35, fertiliserQuantityUnit: 'kg' }],
        ['fieldTomato', 'pesticide', '2026-09-02T17:00:00Z', 'Early blight copper oxychloride spray.', { pesticideName: 'Copper Oxychloride', targetPest: 'Early Blight', pesticideDosage: 2.0, pesticideDosageUnit: 'kg/ha' }],
      ].map(([fieldKey, activityType, iso, notes, details]) => ({
        fieldId:
          fieldKey === 'fieldWheat'
            ? fieldWheat._id
            : fieldKey === 'fieldRice'
              ? fieldRice._id
              : fieldKey === 'fieldSoybean'
                ? fieldSoybean._id
                : fieldTomato._id,
        userId: farmer._id,
        activityType,
        date: new Date(iso),
        notes,
        details,
      })),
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
      {
        title: 'Pre-Monsoon Drainage Channel Inspection Checklist (Draft)',
        category: 'crop_care',
        cropTypes: ['soybean', 'rice'],
        soilTypes: ['black soil', 'clay'],
        summary: 'Prepare field perimeter bunds and drainage outlets before intense monsoon rainfall.',
        content: 'Clear silt from field drains, reinforce low bund corners, and verify runoff outlets do not erode topsoil.',
        images: [],
        severityLevel: 'advisory',
        authorId: advisor._id,
        isPublished: false,
        tags: ['drainage', 'monsoon', 'draft'],
      },
      {
        title: 'Fall Armyworm Scouting Thresholds in Maize Plots (Draft)',
        category: 'pest_indicator',
        cropTypes: ['maize'],
        soilTypes: ['red soil', 'loamy'],
        summary: 'Early whorl scouting protocol to catch larval feeding before cob damage occurs.',
        content: 'Inspect 20 consecutive plants at 5 locations weekly; apply neem-based bio-spray if >10% whorls show window-pane feeding.',
        images: [],
        severityLevel: 'warning',
        authorId: admin._id,
        isPublished: false,
        tags: ['maize', 'armyworm', 'scouting'],
      },
    ]);

    console.log('[AutoSeed] Demo data populated! Farmer login: ramesh.farmer@agrove.org / Password123!');
  } catch (error) {
    console.error(`[AutoSeed] Error during auto-seed: ${error.message}`);
  }
};
