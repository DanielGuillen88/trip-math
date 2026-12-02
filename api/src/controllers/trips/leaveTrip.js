import Trip from '../../models/Trip.js';
import Expense from '../../models/Expense.js';
import Settlement from '../../models/Settlement.js';
import { ERROR_MESSAGES } from '@trip-math/com';
import { calculateTripBalances } from '../../utils/calculateBalances.js';

// @desc    Abandonar voluntariamente un viaje (miembros con saldo a cero)
// @route   POST /api/trips/:id/leave
// @access  Private
const leaveTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_FOUND);
    }

    const userId = req.user._id.toString();

    // 1. El creador no puede abandonar su propio viaje (debe eliminarlo)
    if (trip.owner.toString() === userId) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.TRIP.FORBIDDEN_REMOVE_OWNER);
    }

    // 2. Verificar que pertenece al viaje
    const isMember = trip.members.some((m) => m.user.toString() === userId);
    if (!isMember) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_MEMBER);
    }

    // 3. Verificar que su balance neto es 0 antes de salir
    const [expenses, settlements] = await Promise.all([
      Expense.find({ trip: trip._id, expenseType: 'shared' }),
      Settlement.find({ trip: trip._id }),
    ]);

    const { memberBalances } = calculateTripBalances({
      members: trip.members,
      expenses,
      settlements,
    });

    const userBalance = memberBalances.find(
      (b) => b.user._id.toString() === userId
    );

    if (userBalance && Math.abs(userBalance.netBalance) > 0.01) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.TRIP.PENDING_SETTLEMENTS);
    }

    // 4. Sacar al usuario de trip.members
    trip.members = trip.members.filter((m) => m.user.toString() !== userId);
    await trip.save();

    res.json({
      message: 'Has abandonado el viaje correctamente',
      tripId: trip._id,
    });
  } catch (error) {
    next(error);
  }
};

export default leaveTrip;