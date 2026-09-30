require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Field = require('../models/Field');
const Activity = require('../models/Activity');
const Advisory = require('../models/Advisory');
const { connectDB, disconnectDB } = require('../config/db');

const seedData = async () => {
  try {
    await connectDB();
    console.log('[Seed] Connected to database. Clearing existing records...');

    // Clear collections
    await Promise.all([
      User.deleteMany({}),
      Field.deleteMany({}),
      Activity.deleteMany({}),
      Advisory.deleteMany({})
    ]);

    console.log('[Seed] Creating demo accounts (Farmer and Admin)...');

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

    console.log(`[Seed] Created Farmer: ${farmer.email} and Admin: ${admin.email}`);

    // 2. Create Fields for Farmer (FR-02)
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

    console.log(`[Seed] Created 3 fields: ${fieldWheat.name}, ${fieldRice.name}, ${fieldCorn.name}`);

    // 3. Create Sample Activities (FR-03)
    const activities = await Activity.create([
      // Activities for Field 1 (Wheat / Loamy)
      {
        fieldId: fieldWheat._id,
        userId: farmer._id,
        activityType: 'sowing',
        date: new Date('2026-09-01T08:30:00Z'),
        notes: 'Line sowing performed with seed drill after single deep harrowing.',
        details: {
          seedVariety: 'HD-2967 High Yield',
          seedQuantityKg: 140
        }
      },
      {
        fieldId: fieldWheat._id,
        userId: farmer._id,
        activityType: 'irrigation',
        date: new Date('2026-09-08T06:00:00Z'),
        notes: 'First crown root initiation stage (CRI) drip irrigation completed.',
        details: {
          irrigationMethod: 'drip',
          durationMinutes: 240,
          waterVolumeLiters: 48000
        }
      },
      {
        fieldId: fieldWheat._id,
        userId: farmer._id,
        activityType: 'fertiliser',
        date: new Date('2026-09-15T09:15:00Z'),
        notes: 'Top dressing with Urea split dose prior to rain forecast.',
        details: {
          fertiliserName: 'Urea',
          npkRatio: '46-0-0',
          fertiliserQuantity: 180,
          fertiliserQuantityUnit: 'kg'
        }
      },
      {
        fieldId: fieldWheat._id,
        userId: farmer._id,
        activityType: 'pesticide',
        date: new Date('2026-09-22T16:30:00Z'),
        notes: 'Preventive bio-pesticide spray against early aphid pressure.',
        details: {
          pesticideName: 'Neem Extract 1500ppm',
          targetPest: 'Wheat Aphid (Sitobion avenae)',
          pesticideDosage: 2.5,
          pesticideDosageUnit: 'liters/ha'
        }
      },
      {
        fieldId: fieldWheat._id,
        userId: farmer._id,
        activityType: 'harvest',
        date: new Date('2026-09-28T14:00:00Z'),
        notes: 'Combine harvested under clear sky; grain moisture tested at 11.5%.',
        details: {
          yieldQuantity: 16800,
          yieldUnit: 'kg',
          qualityGrade: 'Grade A'
        }
      },

      // Activities for Field 2 (Rice / Clay)
      {
        fieldId: fieldRice._id,
        userId: farmer._id,
        activityType: 'sowing',
        date: new Date('2026-08-20T07:00:00Z'),
        notes: 'Puddled field transplanting of 24-day nursery seedlings.',
        details: {
          seedVariety: 'Pusa Basmati 1121',
          seedQuantityKg: 110
        }
      },
      {
        fieldId: fieldRice._id,
        userId: farmer._id,
        activityType: 'irrigation',
        date: new Date('2026-08-28T05:30:00Z'),
        notes: 'Standing water level maintained at 5 cm throughout early tillering.',
        details: {
          irrigationMethod: 'flood',
          durationMinutes: 360,
          waterVolumeLiters: 95000
        }
      },
      {
        fieldId: fieldRice._id,
        userId: farmer._id,
        activityType: 'fertiliser',
        date: new Date('2026-09-05T10:00:00Z'),
        notes: 'Basal application of DAP and Potash thoroughly incorporated into clay.',
        details: {
          fertiliserName: 'DAP + MOP',
          npkRatio: '18-46-0 + 0-0-60',
          fertiliserQuantity: 250,
          fertiliserQuantityUnit: 'kg'
        }
      },
      {
        fieldId: fieldRice._id,
        userId: farmer._id,
        activityType: 'harvest',
        date: new Date('2026-09-29T11:00:00Z'),
        notes: 'Hand harvested panicles at peak golden ripeness.',
        details: {
          yieldQuantity: 24500,
          yieldUnit: 'kg',
          qualityGrade: 'Premium'
        }
      },

      // Activities for Field 3 (Corn / Sandy)
      {
        fieldId: fieldCorn._id,
        userId: farmer._id,
        activityType: 'sowing',
        date: new Date('2026-08-10T08:00:00Z'),
        notes: 'Precision ridge planting with 60cm row spacing.',
        details: {
          seedVariety: 'Pioneer P3396 Hybrid',
          seedQuantityKg: 55
        }
      },
      {
        fieldId: fieldCorn._id,
        userId: farmer._id,
        activityType: 'pesticide',
        date: new Date('2026-08-25T17:00:00Z'),
        notes: 'Pheromone trap installation and Bacillus thuringiensis foliar spray.',
        details: {
          pesticideName: 'Dipel Bt Biological Insecticide',
          targetPest: 'Fall Armyworm (Spodoptera frugiperda)',
          pesticideDosage: 1.2,
          pesticideDosageUnit: 'kg/ha'
        }
      }
    ]);

    console.log(`[Seed] Created ${activities.length} activity entries across fields.`);

    // 4. Create Curated Advisory Content (FR-04, FR-05)
    const advisories = await Advisory.create([
      {
        title: 'Precision Nitrogen Scheduling in Loamy Soil for Maximum Wheat Yield',
        category: 'fertiliser_tips',
        cropTypes: ['Wheat'],
        soilTypes: ['Loamy'],
        summary: 'Loamy soil retains nutrients effectively; learn the split-dose schedule for Nitrogen to prevent lodging and maximize grain filling.',
        content: `### Agronomic Overview
Loamy soil has optimal cation exchange capacity and water holding characteristics. Nitrogen should never be applied in a single heavy dose, as this leads to excessive vegetative growth, lodging, and nitrogen leaching.

### Recommended 3-Stage Application Schedule
1. **Basal Stage (Sowing):** Apply 20% of total Nitrogen along with full recommended Phosphorus and Potassium.
2. **Crown Root Initiation (21-25 DAS):** Apply 50% of Nitrogen right before the first irrigation. This drives vigorous tillering.
3. **Booting / Heading Stage (60-65 DAS):** Apply remaining 30% to increase grain protein and thousand-grain weight.

### Critical Tips
- Never apply granular fertiliser when leaves are moist to prevent foliar burn.
- Soil moisture should be near field capacity (50-60%) for optimal root uptake.`,
        images: [
          {
            url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&auto=format&fit=crop',
            caption: 'Golden wheat field during booting stage under balanced nitrogen management'
          }
        ],
        severityLevel: 'info',
        authorId: admin._id,
        isPublished: true,
        tags: ['wheat', 'loam', 'nitrogen', 'fertiliser', 'yield-optimization']
      },
      {
        title: 'Water Management & Aeration Cycles in Heavy Clay Soils for Paddy Rice',
        category: 'crop_care',
        cropTypes: ['Rice'],
        soilTypes: ['Clay'],
        summary: 'Clay soils exhibit high water retention and low percolation. Master intermittent drying cycles to prevent root asphyxiation.',
        content: `### Challenge with Clay Soils
While heavy clay prevents deep percolation losses, continuous submergence can create excessively anaerobic soil conditions, producing hydrogen sulfide toxicity and root blackening.

### Alternate Wetting and Drying (AWD) Protocol
- Maintain 3–5 cm water layer during the first 2 weeks after transplanting.
- Allow water level to naturally recede to 5 cm below soil surface before re-irrigating.
- Introduce a 3-day field aeration window at mid-tillering to stimulate root growth.
- Reflood during flowering and milky grain stage.`,
        images: [
          {
            url: 'https://images.unsplash.com/photo-1530507629858-e4977d30e9e0?w=800&auto=format&fit=crop',
            caption: 'Paddy terrace in heavy alluvial clay with regulated water channels'
          }
        ],
        severityLevel: 'advisory',
        authorId: admin._id,
        isPublished: true,
        tags: ['rice', 'clay', 'irrigation', 'water-management', 'awd']
      },
      {
        title: 'Fall Armyworm (FAW) Early Scouting and Integrated Pest Management in Corn',
        category: 'pest_indicator',
        cropTypes: ['Corn'],
        soilTypes: ['Sandy', 'Loamy'],
        summary: 'Early detection of Fall Armyworm egg clusters and pin-hole windowing is essential to halt severe whorl damage.',
        content: `### Visual Indicators to Watch For
- **Windowpaning:** Young larvae scrape chlorophyll off leaf blades, leaving translucent parchment-like patches.
- **Sawdust Frass:** Coarse yellowish-brown excrement inside the central corn whorl.
- **Inverted Y Shape:** Adult caterpillars have a distinct inverted 'Y' suture on the front of the head capsule.

### Action Threshold & Control
- When 5% to 10% of plants show active leaf windowing:
  1. Handpick egg masses or release *Trichogramma* parasitoid wasps.
  2. Spray *Bacillus thuringiensis* (Bt) or Neem seed kernel extract (NSKE 5%) directly down into the whorls late in the evening.
  3. Avoid synthetic broad-spectrum pyrethroids which eradicate beneficial predators.`,
        images: [
          {
            url: 'https://images.unsplash.com/photo-1601493700631-2b16ec4b4716?w=800&auto=format&fit=crop',
            caption: 'Healthy corn whorls under active IPM monitoring'
          }
        ],
        severityLevel: 'warning',
        authorId: admin._id,
        isPublished: true,
        tags: ['corn', 'fall-armyworm', 'pest-control', 'biological-control']
      },
      {
        title: 'Building Soil Organic Matter (SOM) & Moisture Retention Across Soil Types',
        category: 'general',
        cropTypes: [],
        soilTypes: [],
        summary: 'Universal strategies for increasing soil carbon, beneficial microbial biomass, and moisture retention.',
        content: `### Why Soil Carbon is the Ultimate Buffer
Increasing soil organic matter by just 1% increases soil water storage capacity by up to 140,000 liters per hectare, buffering against drought and reducing irrigation needs.

### 4 Core Principles
1. **Keep Soil Covered:** Utilize green cover crops (sunn hemp, clover, vetch) between primary cash crops.
2. **Minimize Disturbance:** Transition towards conservation tillage or direct drill seeding to preserve fungal mycorrhizal networks.
3. **Crop Rotation Diversity:** Alternate deep-rooted taproot species with shallow fibrous root systems to balance soil structure.
4. **Biochar & Compost Integration:** Add well-rotted farmyard manure (FYM) or composted crop residue before seasonal plowing.`,
        images: [
          {
            url: 'https://images.unsplash.com/photo-1592417817098-8f3d691a4574?w=800&auto=format&fit=crop',
            caption: 'Rich humus-dense farm soil with organic mulch layer'
          }
        ],
        severityLevel: 'info',
        authorId: admin._id,
        isPublished: true,
        tags: ['soil-health', 'organic-carbon', 'cover-crops', 'regenerative-agriculture']
      }
    ]);

    console.log(`[Seed] Created ${advisories.length} curated advisory articles.`);

    console.log('-------------------------------------------------------');
    console.log('✅ Seeding completed successfully!');
    console.log('-------------------------------------------------------');
    console.log('Demo Credentials:');
    console.log('👩‍🌾 Farmer: farmer@agrove.io / farmer123');
    console.log('👨‍🔬 Admin:  admin@agrove.io  / admin123');
    console.log('-------------------------------------------------------');

    await disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error(`[Seed] Error during seeding: ${error.message}`);
    await disconnectDB();
    process.exit(1);
  }
};

seedData();
