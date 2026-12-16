import Trip from '../../models/Trip.js';
import Expense from '../../models/Expense.js';
import { EXPENSE_CATEGORIES, ERROR_MESSAGES } from '@trip-math/com';
import { buildValidatedSplits } from '../../utils/calculateSplits.js';

// @desc    Registrar un nuevo gasto en un viaje
// @route   POST /api/expenses
// @access  Private (miembros del viaje)
const createExpense = async (req, res, next) => {
  try {
    const {
      tripId,
      title,
      amount,
      category = 'Otros',
      expenseType = 'personal',
      paidBy,
      splitType = 'equal',
      splits = [],
      participants = [],
      date,
      notes = '',
    } = req.body;

    if (!tripId) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.TRIP.INVALID_ID);
    }

    if (!title || !title.trim()) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.EXPENSE.INVALID_TITLE);
    }

    if (typeof amount !== 'number' || Number.isNaN(amount) || amount <= 0) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.EXPENSE.INVALID_AMOUNT);
    }

    if (!EXPENSE_CATEGORIES.includes(category)) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.EXPENSE.INVALID_CATEGORY);
    }

    const trip = await Trip.findById(tripId);
    if (!trip) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_FOUND);
    }

    // Verificar que el usuario autenticado es miembro del viaje
    const isMember = trip.members.some(
      (m) => m.user.toString() === req.user._id.toString()
    );
    if (!isMember) {
      res.status(403);
      throw new Error(ERROR_MESSAGES.TRIP.FORBIDDEN_ACCESS);
    }

    // Verificar que quien pagó (paidBy, por defecto req.user._id) pertenece al viaje
    const payerId = (paidBy || req.user._id).toString();
    const isPayerMember = trip.members.some((m) => m.user.toString() === payerId);
    if (!isPayerMember) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.EXPENSE.INVALID_PAID_BY);
    }

    let splitResult;
    try {
      splitResult = buildValidatedSplits({
        amount,
        expenseType,
        splitType,
        splits,
        participants,
        tripMembers: trip.members,
      });
    } catch (err) {
      res.status(err.statusCode || 400);
      throw err;
    }

    const expense = await Expense.create({
      trip: trip._id,
      title: title.trim(),
      amount: Math.round(amount * 100) / 100,
      category,
      expenseType,
      paidBy: payerId,
      splitType: splitResult.finalSplitType,
      splits: splitResult.finalSplits,
      date: date || Date.now(),
      notes: notes.trim(),
    });

    const populatedExpense = await expense.populate([
      { path: 'paidBy', select: 'name phone' },
      { path: 'splits.user', select: 'name phone' },
    ]);

    res.status(201).json(populatedExpense);
  } catch (error) {
    next(error);
  }
};

export default createExpense;