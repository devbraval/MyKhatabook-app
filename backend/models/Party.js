import mongoose from 'mongoose';

const partySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['customer', 'supplier'],
      default: 'customer',
    },
  },
  {
    timestamps: true,
  }
);

const Party = mongoose.models.Party || mongoose.model('Party', partySchema);
export default Party;
