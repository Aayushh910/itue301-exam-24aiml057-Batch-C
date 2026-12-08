import mongoose from 'mongoose';

const hubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Hub name is required'],
      trim: true,
      maxlength: [120, 'Hub name cannot exceed 120 characters'],
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: [80, 'City name cannot exceed 80 characters'],
    },
    pincode: {
      type: String,
      required: [true, 'Pincode is required'],
      trim: true,
      match: [/^\d{6}$/, 'Pincode must be a valid 6-digit number'],
    },
    isOperational: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Hub = mongoose.model('Hub', hubSchema);

export default Hub;
