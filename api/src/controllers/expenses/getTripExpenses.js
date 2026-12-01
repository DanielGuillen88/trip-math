import Trip from '../../models/Trip.js';
import Expense from '../../models/Expense.js';
import { ERROR_MESSAGES } from '@trip-math/com';

// @desc    Obtener los gastos de un viaje (compartidos + personales propios)
// @route   GET /api/expenses/trip/:tripId
// @access  Private (miembros del viaje)
const getTripExpenses = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.tripId);
    if (!trip) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_FOUND);
    }

    const isMember = trip.members.some(
      (m) => m.user.toString() === req.user._id.toString()
    );
    if (!isMember) {
      res.status(403);
      throw new Error(ERROR_MESSAGES.TRIP.FORBIDDEN_ACCESS);
    }

    const expenses = await Expense.find({
      trip: trip._id,
      $or: [
        { expenseType: 'shared' },
        { expenseType: 'personal', paidBy: req.user._id },
      ],
    })
      .populate('paidBy', 'name phone')
      .populate('splits.user', 'name phone')
      .sort({ date: -1, createdAt: -1 });

    res.json(expenses);
  } catch (error) {
    next(error);
  }
};

export default getTripExpenses;