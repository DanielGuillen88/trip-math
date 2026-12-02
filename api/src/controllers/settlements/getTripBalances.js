import Trip from '../../models/Trip.js';
import Expense from '../../models/Expense.js';
import Settlement from '../../models/Settlement.js';
import { ERROR_MESSAGES } from '@trip-math/com';
import { calculateTripBalances } from '../../utils/calculateBalances.js';

// @desc    Calcular balances, deudas simplificadas e historial de liquidaciones del viaje
// @route   GET /api/settlements/trip/:tripId
// @access  Private (miembros del viaje)
const getTripBalances = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.tripId).populate('members.user', 'name phone');

    if (!trip) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_FOUND);
    }

    const isMember = trip.members.some(
      (m) => m.user._id.toString() === req.user._id.toString()
    );
    if (!isMember) {
      res.status(403);
      throw new Error(ERROR_MESSAGES.TRIP.FORBIDDEN_ACCESS);
    }

    const [expenses, settlements] = await Promise.all([
      Expense.find({ trip: trip._id, expenseType: 'shared' }),
      Settlement.find({ trip: trip._id })
        .populate('from', 'name phone')
        .populate('to', 'name phone')
        .sort({ date: -1, createdAt: -1 }),
    ]);

    const totalSharedSpent =
      Math.round(expenses.reduce((acc, item) => acc + item.amount * 100, 0)) / 100;

    const { memberBalances, suggestedSettlements } = calculateTripBalances({
      members: trip.members,
      expenses,
      settlements,
    });

    res.json({
      tripId: trip._id,
      currency: trip.currency,
      budget: trip.budget,
      totalSharedSpent,
      memberBalances,
      suggestedSettlements,
      settlementHistory: settlements,
    });
  } catch (error) {
    next(error);
  }
};

export default getTripBalances;