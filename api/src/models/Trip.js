import mongoose from 'mongoose';
import { ERROR_MESSAGES, TRIP_ROLES } from '@trip-math/com';


// Sub-esquema para cada participante confirmado del viaje
const memberSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: TRIP_ROLES,
      default: 'member',
    },
  },
  { _id: false }
);

// Esquema principal del Viaje
const tripSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, ERROR_MESSAGES.TRIP.TITLE_REQUIRED],
      trim: true,
    },
    destination: {
      type: String,
      required: [true, ERROR_MESSAGES.TRIP.MISSING_FIELDS],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },
    budget: {
      type: Number,
      required: true,
      min: [1, ERROR_MESSAGES.TRIP.INVALID_BUDGET],
    },
    currency: {
      type: String,
      default: 'EUR',
      uppercase: true,
      trim: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: [memberSchema],
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Trip', tripSchema);