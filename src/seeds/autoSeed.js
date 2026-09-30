const User = require('../models/User');
const Field = require('../models/Field');
const Activity = require('../models/Activity');
const Advisory = require('../models/Advisory');

const autoSeedIfEmpty = async () => {
  try {
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      return; // Already populated
    }

    console.log('[AutoSeed] Database is empty. Populating demo farmer, admin, fields, activities & advisories...');

    // 1. Create Users
    const farmer = await User.create({
      name: 'Ramesh Patel',
      email: 'farmer@agrove.io',
      password: 'farmer123',
      role: 'farmer',
      farmName: 'Green Valley Organic Farms',
      location: 'Ludhiana, Punjab'
    });

    const admin = await User.create({
      name: 'Dr. Anita Sharma (Senior Agronomist)',
      email: 'admin@agrove.io',
      password: 'admin123',
      role: 'admin',
      farmName: 'Agrove Research Institute',
      location: 'New Delhi, India'
    });

    // 2. Create Fields
    const fieldWheat = await Field.create({
      name: 'North Acre Plot A',
      areaHectares: 3.5,
      mainCrop: 'Wheat',
      soilType: 'Loamy',
      userId: farmer._id,
      locationDescription: 'Sector 4, Upper Canal Terrace'
    });

    const fieldRice = await Field.create({
      name: 'East Basin Lowlands',
      areaHectares: 5.2,
      mainCrop: 'Rice',
      soilType: 'Clay',
      userId: farmer._id,
      locationDescription: 'Basin Plot adjacent to secondary irrigation canal'
    });

    const fieldCorn = await Field.create({
      name: 'Sunny Valley Block',
      areaHectares: 2.8,
      mainCrop: 'Corn',
      soilType: 'Sandy',
      userId: farmer._id,
      locationDescription: 'Southern hillside exposure'
    });

    // 3. Create Sample Activities
    await Activity.create([
      {
        fieldId: fieldWheat._id,
        userId: farmer._id,
        activityType: 'sowing',
        date: new Date('2026-09-01T08:30:00Z'),
        notes: 'Line sowing performed with seed drill after single deep harrowing.',
        details: { seedVariety: 'HD-2967 High Yield', seedQuantityKg: 140 }
      },
      {
        fieldId: fieldWheat._id,
        userId: farmer._id,
        activityType: 'irrigation',
        date: new Date('2026-09-08T06:00:00Z'),
        notes: 'First crown root initiation stage (CRI) drip irrigation completed.',
        details: { irrigationMethod: 'drip', durationMinutes: 240, waterVolumeLiters: 48000 }
      },
      {
        fieldId: fieldWheat._id,
        userId: farmer._id,
        activityType: 'fertiliser',
        date: new Date('2026-09-15T09:15:00Z'),
        notes: 'Top dressing with Urea split dose prior to rain forecast.',
        details: { fertiliserName: 'Urea', npkRatio: '46-0-0', fertiliserQuantity: 180, fertiliserQuantityUnit: 'kg' }
      },
      {
        fieldId: fieldWheat._id,
        userId: farmer._id,
        activityType: 'pesticide',
        date: new Date('2026-09-22T16:30:00Z'),
        notes: 'Preventive bio-pesticide spray against early aphid pressure.',
        details: { pesticideName: 'Neem Extract 1500ppm', targetPest: 'Wheat Aphid', pesticideDosage: 2.5, pesticideDosageUnit: 'liters/ha' }
      },
      {
        fieldId: fieldWheat._id,
        userId: farmer._id,
        activityType: 'harvest',
        date: new Date('2026-09-28T14:00:00Z'),
        notes: 'Combine harvested under clear sky; grain moisture tested at 11.5%.',
        details: { yieldQuantity: 16800, yieldUnit: 'kg', qualityGrade: 'Grade A' }
      },
      {
        fieldId: fieldRice._id,
        userId: farmer._id,
        activityType: 'sowing',
        date: new Date('2026-08-20T07:00:00Z'),
        notes: 'Puddled field transplanting of 24-day nursery seedlings.',
        details: { seedVariety: 'Pusa Basmati 1121', seedQuantityKg: 110 }
      },
      {
        fieldId: fieldRice._id,
        userId: farmer._id,
        activityType: 'irrigation',
        date: new Date('2026-08-28T05:30:00Z'),
        notes: 'Standing water level maintained at 5 cm throughout early tillering.',
        details: { irrigationMethod: 'flood', durationMinutes: 360, waterVolumeLiters: 95000 }
      },
      {
        fieldId: fieldRice._id,
        userId: farmer._id,
        activityType: 'fertiliser',
        date: new Date('2026-09-05T10:00:00Z'),
        notes: 'Basal application of DAP and Potash thoroughly incorporated into clay.',
        details: { fertiliserName: 'DAP + MOP', npkRatio: '18-46-0 + 0-0-60', fertiliserQuantity: 250, fertiliserQuantityUnit: 'kg' }
      },
      {
        fieldId: fieldRice._id,
        userId: farmer._id,
        activityType: 'harvest',
        date: new Date('2026-09-29T11:00:00Z'),
        notes: 'Hand harvested panicles at peak golden ripeness.',
        details: { yieldQuantity: 24500, yieldUnit: 'kg', qualityGrade: 'Premium' }
      },
      {
        fieldId: fieldCorn._id,
        userId: farmer._id,
        activityType: 'sowing',
        date: new Date('2026-08-10T08:00:00Z'),
        notes: 'Precision ridge planting with 60cm row spacing.',
        details: { seedVariety: 'Pioneer P3396 Hybrid', seedQuantityKg: 55 }
      },
      {
        fieldId: fieldCorn._id,
        userId: farmer._id,
        activityType: 'pesticide',
        date: new Date('2026-08-25T17:00:00Z'),
        notes: 'Pheromone trap installation and Bacillus thuringiensis foliar spray.',
        details: { pesticideName: 'Dipel Bt Biological Insecticide', targetPest: 'Fall Armyworm', pesticideDosage: 1.2, pesticideDosageUnit: 'kg/ha' }
      }
    ]);

    // 4. Create Advisory Content
    await Advisory.create([
      {
        title: 'Precision Nitrogen Scheduling in Loamy Soil for Maximum Wheat Yield',
        category: 'fertiliser_tips',
        cropTypes: ['Wheat'],
        soilTypes: ['Loamy'],
        summary: 'Loamy soil retains nutrients effectively; learn the split-dose schedule for Nitrogen to prevent lodging and maximize grain filling.',
        content: `### Agronomic Overview\nLoamy soil has optimal cation exchange capacity and water holding characteristics. Nitrogen should never be applied in a single heavy dose.\n\n### Application Schedule\n- **Basal:** 20% total N\n- **CRI Stage (21-25 DAS):** 50% total N before first irrigation\n- **Booting (60-65 DAS):** Remaining 30% to maximize thousand-grain weight.`,
        images: [{ url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&auto=format&fit=crop', caption: 'Wheat field at booting stage' }],
        severityLevel: 'info',
        authorId: admin._id,
        isPublished: true,
        tags: ['wheat', 'loam', 'nitrogen', 'fertiliser']
      },
      {
        title: 'Water Management & Aeration Cycles in Heavy Clay Soils for Paddy Rice',
        category: 'crop_care',
        cropTypes: ['Rice'],
        soilTypes: ['Clay'],
        summary: 'Clay soils exhibit high water retention and low percolation. Master intermittent drying cycles to prevent root asphyxiation.',
        content: `### Challenge with Clay Soils\nClay prevents deep percolation losses, but continuous submergence creates anaerobic conditions.\n\n### AWD Protocol\n- Maintain 3-5 cm water layer in early stage.\n- Allow natural recession before reflooding.\n- Introduce 3-day aeration at mid-tillering.`,
        images: [{ url: 'https://images.unsplash.com/photo-1530507629858-e4977d30e9e0?w=800&auto=format&fit=crop', caption: 'Paddy terrace in heavy clay' }],
        severityLevel: 'advisory',
        authorId: admin._id,
        isPublished: true,
        tags: ['rice', 'clay', 'irrigation', 'awd']
      },
      {
        title: 'Fall Armyworm (FAW) Early Scouting and Integrated Pest Management in Corn',
        category: 'pest_indicator',
        cropTypes: ['Corn'],
        soilTypes: ['Sandy', 'Loamy'],
        summary: 'Early detection of Fall Armyworm egg clusters and pin-hole windowing is essential to halt severe whorl damage.',
        content: `### Indicators\n- Translucent windowpaning on leaf blades\n- Coarse sawdust frass in central whorls\n- Distinct inverted Y suture on caterpillar head.\n\n### Control\nSpray Bacillus thuringiensis (Bt) or Neem extract (1500ppm) into whorls in the evening.`,
        images: [{ url: 'https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?w=800&auto=format&fit=crop', caption: 'Healthy corn crop under IPM monitoring' }],
        severityLevel: 'warning',
        authorId: admin._id,
        isPublished: true,
        tags: ['corn', 'fall-armyworm', 'pest-control']
      },
      {
        title: 'Building Soil Organic Matter (SOM) & Moisture Retention Across Soil Types',
        category: 'general',
        cropTypes: [],
        soilTypes: [],
        summary: 'Universal strategies for increasing soil carbon, beneficial microbial biomass, and moisture retention.',
        content: `### Key Strategies\n1. Cover cropping with legumes.\n2. Minimal soil disturbance and conservation tillage.\n3. Diverse crop rotations.\n4. Well-rotted compost additions.`,
        images: [{ url: 'https://images.unsplash.com/photo-1592417817098-8f3d691a4574?w=800&auto=format&fit=crop', caption: 'Organic humus-rich soil' }],
        severityLevel: 'info',
        authorId: admin._id,
        isPublished: true,
        tags: ['soil-health', 'organic-carbon', 'regenerative-agriculture']
      }
    ]);

    console.log('[AutoSeed] ✅ Demo data successfully populated!');
  } catch (error) {
    console.error(`[AutoSeed] Error during auto-seed: ${error.message}`);
  }
};

module.exports = { autoSeedIfEmpty };
