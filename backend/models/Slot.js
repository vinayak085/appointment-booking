import mongoose from 'mongoose';

const slotSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    startTime: {
      type: Date,
      required: [true, 'Please add a start time'],
    },
    endTime: {
      type: Date,
      required: [true, 'Please add an end time'],
    },
    isBooked: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Unique compound index to prevent duplicate slot times for the same provider
slotSchema.index({ provider: 1, startTime: 1, endTime: 1 }, { unique: true });

const Slot = mongoose.model('Slot', slotSchema);
export default Slot;
