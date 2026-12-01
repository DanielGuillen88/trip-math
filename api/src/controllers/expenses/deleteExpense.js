import Trip from '../../models/Trip.js';
import Expense from '../../models/Expense.js';
import { ERROR_MESSAGES } from '@trip-math/com';

// @desc    Eliminar un gasto
// @route   DELETE /api/expenses/:id
// @access  Private (pagador del gasto u owner del viaje)
const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.EXPENSE.NOT_FOUND);
    }

    const trip = await Trip.findById(expense.trip);
    if (!trip) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_FOUND);
    }

    const isPayer = expense.paidBy.toString() === req.user._id.toString();
    const isOwner = trip.owner.toString() === req.user._id.toString();

    if (!isPayer && !isOwner) {
      res.status(403);
      throw new Error(ERROR_MESSAGES.EXPENSE.FORBIDDEN_ACTION);
    }

    await expense.deleteOne();

    res.json({ message: 'Gasto eliminado correctamente', _id: expense._id });
  } catch (error) {
    next(error);
  }
};

export default deleteExpense;