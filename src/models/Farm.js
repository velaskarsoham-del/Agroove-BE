import mongoose from 'mongoose';

const farmSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Farm name is required'],
      trim: true,
      minlength: [2, 'Farm name must be at least 2 characters long'],
      maxlength: [100, 'Farm name cannot exceed 100 characters'],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farm owner is required'],
    },
    location: {
      address: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      country: { type: String, trim: true, default: 'India' },
      coordinates: {
        lat: { type: Number, min: -90, max: 90, default: null },
        lng: { type: Number, min: -180, max: 180, default: null },
      },
    },
    totalArea: {
      type: Number,
      min: [0, 'Total area must be a positive number'],
      default: 0,
    },
    climateZone: {
      type: String,
      trim: true,
      default: 'Tropical/Subtropical',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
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

// Indexes for query performance (NFR-02 Scalability)
farmSchema.index({ owner: 1, createdAt: -1 });
farmSchema.index({ owner: 1, name: 1 });
farmSchema.index({ name: 'text', description: 'text' });

const Farm = mongoose.model('Farm', farmSchema);
export default Farm;
