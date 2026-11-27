import mongoose from 'mongoose';

// Sub-esquema para cada participante que debe asumir una parte de un gasto compartido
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
      min: [0, 'La parte asignada no puede ser negativa'],
    },
  },
  { _id: false }
);

// Esquema principal del Gasto
const expenseSchema = new mongoose.Schema(
  {
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true, // Acelera la consulta de todos los gastos de un viaje
    },
    title: {
      type: String,
      required: [true, 'La descripción del gasto es obligatoria'],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, 'El importe es obligatorio'],
      min: [0.01, 'El importe debe ser mayor que 0'],
    },
    category: {
      type: String,
      enum: ['transport', 'accommodation', 'food', 'activities', 'shopping', 'other'],
      default: 'other',
    },
    expenseType: {
      type: String,
      enum: ['personal', 'shared'],
      default: 'shared',
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true, // Quien pagó el gasto (y el dueño exclusivo si es 'personal')
    },
    splitType: {
      type: String,
      enum: ['equal', 'exact', 'none'],
      default: 'equal',
    },
    splits: [splitSchema], // Vacío ([]) cuando expenseType es 'personal'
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