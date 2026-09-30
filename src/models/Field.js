const mongoose = require('mongoose');

const FieldSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Field name is required'],
      trim: true,
      maxlength: [120, 'Field name cannot exceed 120 characters']
    },
    areaHectares: {
      type: Number,
      required: [true, 'Area in hectares is required'],
      min: [0.01, 'Area must be greater than 0']
    },
    mainCrop: {
      type: String,
      required: [true, 'Main crop is required'],
      trim: true,
      maxlength: [80, 'Crop name cannot exceed 80 characters']
    },
    soilType: {
      type: String,
      required: [true, 'Soil type is required'],
      trim: true,
      enum: {
        values: ['Clay', 'Sandy', 'Loamy', 'Silt', 'Peaty', 'Chalky', 'Alluvial', 'Black', 'Red', 'Other'],
        message: '{VALUE} is not a supported soil type'
      }
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Field must belong to a farmer'],
      index: true
    },
    locationDescription: {
      type: String,
      trim: true,
      maxlength: [200, 'Location description cannot exceed 200 characters']
    }
  },
  {
    timestamps: true
  }
);

// Indexes for fast lookup by user and crop
FieldSchema.index({ userId: 1, name: 1 });
FieldSchema.index({ mainCrop: 1, soilType: 1 });

module.exports = mongoose.model('Field', FieldSchema);
