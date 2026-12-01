import mongoose from 'mongoose';

const ActivitySchema = new mongoose.Schema(
  {
    fieldId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Field',
      required: [true, 'Field ID is required'],
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    activityType: {
      type: String,
      required: [true, 'Activity type is required'],
      enum: {
        values: ['sowing', 'irrigation', 'pesticide', 'fertiliser', 'harvest'],
        message: '{VALUE} is not a valid activity type. Allowed: sowing, irrigation, pesticide, fertiliser, harvest',
      },
      index: true,
    },
    date: {
      type: Date,
      required: [true, 'Activity date is required'],
      default: Date.now,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
      default: '',
    },
    // Activity-specific attributes supporting yield analysis (FR-08) & detailed reporting
    details: {
      // Sowing attributes
      seedVariety: { type: String, trim: true },
      seedQuantityKg: { type: Number, min: 0 },

      // Irrigation attributes
      irrigationMethod: {
        type: String,
        enum: ['drip', 'sprinkler', 'flood', 'furrow', 'rainfed', 'other'],
        default: 'other',
      },
      durationMinutes: { type: Number, min: 0 },
      waterVolumeLiters: { type: Number, min: 0 },

      // Pesticide / Chemical attributes
      pesticideName: { type: String, trim: true },
      targetPest: { type: String, trim: true },
      pesticideDosage: { type: Number, min: 0 },
      pesticideDosageUnit: { type: String, trim: true },

      // Fertiliser attributes
      fertiliserName: { type: String, trim: true },
      npkRatio: { type: String, trim: true },
      fertiliserQuantity: { type: Number, min: 0 },
      fertiliserQuantityUnit: { type: String, trim: true },

      // Harvest attributes (Fulfilling FR-08 Yield summaries)
      yieldQuantity: { type: Number, min: 0 },
      yieldUnit: {
        type: String,
        enum: ['kg', 'tonnes', 'quintals', 'bags'],
        default: 'kg',
      },
      qualityGrade: {
        type: String,
        enum: ['Grade A', 'Grade B', 'Standard', 'Premium'],
        default: 'Standard',
      },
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

// Compound indexes for optimal retrieval
ActivitySchema.index({ fieldId: 1, date: -1 });
ActivitySchema.index({ userId: 1, date: -1 });
ActivitySchema.index({ userId: 1, activityType: 1, date: -1 });
ActivitySchema.index({ userId: 1, fieldId: 1, date: -1 });
ActivitySchema.index({ userId: 1, fieldId: 1, activityType: 1, date: -1 });

const Activity = mongoose.model('Activity', ActivitySchema);
export default Activity;
