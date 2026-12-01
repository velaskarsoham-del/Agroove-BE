import mongoose from 'mongoose';

const VALID_SOIL_TYPES = [
  'Clay',
  'Sandy',
  'Loamy',
  'Silt',
  'Peaty',
  'Chalky',
  'Loam',
  'Clay Loam',
  'Sandy Loam',
  'Black Soil',
  'Red Soil',
  'Alluvial',
  'Alluvial Soil',
  'Laterite Soil',
  'Sandy Soil',
  'Other',
];

const VALID_FIELD_STATUSES = ['active', 'fallow', 'harvested', 'preparing'];

const VALID_IRRIGATION_TYPES = [
  'Drip',
  'Sprinkler',
  'Flood',
  'Rainfed',
  'Furrow',
  'Manual',
  'Other',
];

const fieldSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Field name is required'],
      trim: true,
      minlength: [2, 'Field name must be at least 2 characters long'],
      maxlength: [100, 'Field name cannot exceed 100 characters'],
    },
    farm: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Farm',
      required: [true, 'Farm ID reference is required'],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Field owner reference is required'],
    },
    area: {
      type: Number,
      required: [true, 'Field area in hectares is required'],
      min: [0.01, 'Field area must be greater than 0 hectares'],
      max: [100000, 'Field area exceeds realistic maximum limit'],
    },
    mainCrop: {
      type: String,
      required: [true, 'Main crop is required'],
      trim: true,
      minlength: [2, 'Crop name must be at least 2 characters long'],
      maxlength: [100, 'Crop name cannot exceed 100 characters'],
      index: true,
    },
    soilType: {
      type: String,
      required: [true, 'Soil type is required'],
      enum: {
        values: VALID_SOIL_TYPES,
        message: '{VALUE} is not a valid soil type. Choose from: ' + VALID_SOIL_TYPES.join(', '),
      },
      index: true,
    },
    status: {
      type: String,
      enum: {
        values: VALID_FIELD_STATUSES,
        message: '{VALUE} is not a valid status',
      },
      default: 'active',
      index: true,
    },
    irrigationType: {
      type: String,
      enum: {
        values: VALID_IRRIGATION_TYPES,
        message: '{VALUE} is not a valid irrigation type',
      },
      default: 'Rainfed',
    },
    boundaries: [
      {
        lat: { type: Number, min: -90, max: 90 },
        lng: { type: Number, min: -180, max: 180 },
      },
    ],
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound Indexes for NFR-02 Scalability & Query Performance
fieldSchema.index({ farm: 1, name: 1 }, { unique: true });
fieldSchema.index({ owner: 1, createdAt: -1 });
fieldSchema.index({ farm: 1, mainCrop: 1 });
fieldSchema.index({ owner: 1, soilType: 1 });
fieldSchema.index({ name: 'text', mainCrop: 'text' });

export { VALID_SOIL_TYPES, VALID_FIELD_STATUSES, VALID_IRRIGATION_TYPES };

const Field = mongoose.model('Field', fieldSchema);
export default Field;
