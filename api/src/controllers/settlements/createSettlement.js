import mongoose from 'mongoose';
import Trip from '../../models/Trip.js';
import Settlement from '../../models/Settlement.js';
import { PAYMENT_METHODS, ERROR_MESSAGES } from '@trip-math/com';

// @desc    Registrar una liquidación / pago entre dos miembros del viaje
// @route   POST /api/settlements
// @access  Private (miembros del viaje)
const createSettlement = async (req, res, next) => {
  try {
    const {
      tripId,
      from,
      to,
      amount,
      paymentMethod = 'bizum',
      date,
      notes = '',
      expenseIds = [], // 1. Recibir expenseIds
    } = req.body;

    if (!tripId) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.TRIP.INVALID_ID);
    }

    if (!from) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.SETTLEMENT.MISSING_PAYER);
    }

    if (!to) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.SETTLEMENT.MISSING_RECIPIENT);
    }

    if (from.toString() === to.toString()) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.SETTLEMENT.SAME_USER);
    }

    if (typeof amount !== 'number' || Number.isNaN(amount) || amount <= 0) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.SETTLEMENT.INVALID_AMOUNT);
    }

    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.EXPENSE.INVALID_CATEGORY);
    }

    const trip = await Trip.findById(tripId);
    if (!trip) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_FOUND);
    }

    const memberIds = trip.members.map((m) => m.user.toString());

    // Verificar que el usuario conectado pertenece al viaje
    if (!memberIds.includes(req.user._id.toString())) {
      res.status(403);
      throw new Error(ERROR_MESSAGES.TRIP.FORBIDDEN_ACCESS);
    }

    // Verificar que tanto pagador como receptor pertenecen al viaje
    if (!memberIds.includes(from.toString()) || !memberIds.includes(to.toString())) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_MEMBER);
    }

    // 2. Validar ExpenseIds
    const validExpenseIds = Array.isArray(expenseIds)
      ? [...new Set(expenseIds.filter((id) => mongoose.Types.ObjectId.isValid(id)))]
      : [];

    const settlement = await Settlement.create({
      trip: trip._id,
      from,
      to,
      amount: Math.round(amount * 100) / 100,
      paymentMethod,
      date: date || Date.now(),
      notes: notes.trim(),
      expenseIds: validExpenseIds,
      createdBy: req.user._id,
    });

    const populatedSettlement = await settlement.populate([
      { path: 'from', select: 'name phone' },
      { path: 'to', select: 'name phone' },
    ]);

    res.status(201).json(populatedSettlement);
  } catch (error) {
    next(error);
  }
};

export default createSettlement;