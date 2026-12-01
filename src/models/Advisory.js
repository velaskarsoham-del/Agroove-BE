import mongoose from 'mongoose';

const AdvisoryImageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: [true, 'Image URL is required'],
      trim: true,
    },
    caption: {
      type: String,
      trim: true,
      maxlength: [200, 'Caption cannot exceed 200 characters'],
    },
    altText: {
      type: String,
      trim: true,
      default: 'Advisory illustrative guidance image',
    },
  },
  { _id: false }
);

const AdvisorySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Advisory title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: ['crop_care', 'pest_indicator', 'fertiliser_tips', 'general'],
        message: '{VALUE} is not a supported advisory category',
      },
      index: true,
    },
    cropTypes: [
      {
        type: String,
        trim: true,
      },
    ],
    soilTypes: [
      {
        type: String,
        trim: true,
      },
    ],
    summary: {
      type: String,
      required: [true, 'A brief summary is required for card previews'],
      trim: true,
      maxlength: [350, 'Summary cannot exceed 350 characters'],
    },
    content: {
      type: String,
      required: [true, 'Full advisory content is required'],
    },
    images: {
      type: [AdvisoryImageSchema],
      default: [],
    },
    severityLevel: {
      type: String,
      enum: ['info', 'advisory', 'warning', 'critical'],
      default: 'advisory',
    },
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Author user ID is required'],
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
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

// Text index for full-text search across title, summary, and content
AdvisorySchema.index({ title: 'text', summary: 'text', content: 'text', tags: 'text' });

// Multikey indexes for fast query matching in Contextual Advisory (AC-04)
AdvisorySchema.index({ cropTypes: 1, isPublished: 1 });
AdvisorySchema.index({ soilTypes: 1, isPublished: 1 });
AdvisorySchema.index({ category: 1, isPublished: 1 });
AdvisorySchema.index({ isPublished: 1, updatedAt: -1 });
AdvisorySchema.index({ updatedAt: -1 });

const Advisory = mongoose.model('Advisory', AdvisorySchema);
export default Advisory;
