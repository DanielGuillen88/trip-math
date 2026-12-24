import mongoose from 'mongoose';
import { PAYMENT_METHODS, ERROR_MESSAGES } from '@trip-math/com';

const settlementSchema = new mongoose.Schema(
  {
    expenseIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Expense' }],
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true, // deudor
    },
    to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true, // destinatario
    },
    amount: {
      type: Number,
      required: [true, ERROR_MESSAGES.SETTLEMENT.INVALID_AMOUNT],
      min: [0.01, ERROR_MESSAGES.SETTLEMENT.INVALID_AMOUNT],
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'bizum',
    },
    date: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Settlement', settlementSchema);