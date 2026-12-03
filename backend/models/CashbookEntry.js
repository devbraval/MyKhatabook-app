import mongoose from 'mongoose';

const cashbookEntrySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['in', 'out'],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    note: {
      type: String,
      default: '',
      trim: true,
    },
    paymentMode: {
      type: String,
      enum: ['cash', 'upi', 'net_banking', 'card', 'online', 'other'],
      default: 'cash',
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const CashbookEntry =
  mongoose.models.CashbookEntry ||
  mongoose.model('CashbookEntry', cashbookEntrySchema);
export default CashbookEntry;
