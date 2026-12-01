import Trip from '../../models/Trip.js';
import Expense from '../../models/Expense.js';
import { EXPENSE_CATEGORIES, ERROR_MESSAGES } from '@trip-math/com';
import { buildValidatedSplits } from '../../utils/calculateSplits.js';

// @desc    Actualizar un gasto
// @route   PUT /api/expenses/:id
// @access  Private (pagador del gasto u owner del viaje)
const updateExpense = async (req, res, next) => {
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

    const {
      title,
      amount,
      category,
      expenseType,
      paidBy,
      splitType,
      splits,
      participants,
      date,
      notes,
    } = req.body;

    if (title !== undefined) {
      if (!title.trim()) {
        res.status(400);
        throw new Error(ERROR_MESSAGES.EXPENSE.INVALID_TITLE);
      }
      expense.title = title.trim();
    }

    if (amount !== undefined) {
      if (typeof amount !== 'number' || Number.isNaN(amount) || amount <= 0) {
        res.status(400);
        throw new Error(ERROR_MESSAGES.EXPENSE.INVALID_AMOUNT);
      }
      expense.amount = Math.round(amount * 100) / 100;
    }

    if (category !== undefined) {
      if (!EXPENSE_CATEGORIES.includes(category)) {
        res.status(400);
        throw new Error(ERROR_MESSAGES.EXPENSE.INVALID_CATEGORY);
      }
      expense.category = category;
    }

    if (paidBy !== undefined) {
      const isPayerMember = trip.members.some((m) => m.user.toString() === paidBy.toString());
      if (!isPayerMember) {
        res.status(400);
        throw new Error(ERROR_MESSAGES.EXPENSE.INVALID_PAID_BY);
      }
      expense.paidBy = paidBy;
    }

    if (date !== undefined) expense.date = date;
    if (notes !== undefined) expense.notes = notes.trim();

    const nextExpenseType = expenseType ?? expense.expenseType;
    const nextSplitType = splitType ?? expense.splitType;

    try {
      const splitResult = buildValidatedSplits({
        amount: expense.amount,
        expenseType: nextExpenseType,
        splitType: nextSplitType,
        splits: splits ?? expense.splits,
        participants: participants ?? expense.splits.map((s) => s.user.toString()),
        tripMembers: trip.members,
      });

      expense.expenseType = nextExpenseType;
      expense.splitType = splitResult.finalSplitType;
      expense.splits = splitResult.finalSplits;
    } catch (err) {
      res.status(err.statusCode || 400);
      throw err;
    }

    await expense.save();

    const populatedExpense = await expense.populate([
      { path: 'paidBy', select: 'name phone' },
      { path: 'splits.user', select: 'name phone' },
    ]);

    res.json(populatedExpense);
  } catch (error) {
    next(error);
  }
};

export default updateExpense;