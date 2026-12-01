import mongoose from 'mongoose';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_TYPES,
  SPLIT_TYPES,
  ERROR_MESSAGES,
} from '@trip-math/com';

const splitSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [0, ERROR_MESSAGES.EXPENSE.INVALID_AMOUNT],
    },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, ERROR_MESSAGES.EXPENSE.INVALID_TITLE],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, ERROR_MESSAGES.EXPENSE.INVALID_AMOUNT],
      min: [0.01, ERROR_MESSAGES.EXPENSE.INVALID_AMOUNT],
    },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      default: 'other',
    },
    expenseType: {
      type: String,
      enum: EXPENSE_TYPES,
      default: 'personal',
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, ERROR_MESSAGES.EXPENSE.INVALID_PAID_BY],
    },
    splitType: {
      type: String,
      enum: SPLIT_TYPES,
      default: 'equal',
    },
    splits: [splitSchema],
    date: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Expense', expenseSchema);