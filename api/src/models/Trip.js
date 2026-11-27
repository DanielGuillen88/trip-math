import mongoose from 'mongoose';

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
      enum: ['owner', 'member'],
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
      required: [true, 'El título del viaje es obligatorio'],
      trim: true,
    },
    destination: {
      type: String,
      trim: true,
      default: '',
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
      default: 0,
      min: [0, 'El presupuesto no puede ser negativo'],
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