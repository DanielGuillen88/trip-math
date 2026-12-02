import Trip from '../../models/Trip.js';
import Expense from '../../models/Expense.js';
import Settlement from '../../models/Settlement.js';
import { ERROR_MESSAGES } from '@trip-math/com';
import { calculateTripBalances } from '../../utils/calculateBalances.js';

// @desc    Expulsar a un miembro del viaje (solo owner puede y sin deudas pendientes)
// @route   DELETE /api/trips/:id/members/:userId
// @access  Private
const removeTripMember = async (req, res, next) => {
  try {
    const { id: tripId, userId: targetUserId } = req.params;

    const trip = await Trip.findById(tripId);
    if (!trip) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_FOUND);
    }

    // 1. Verificar que quien expulsa es el creador (owner)
    if (trip.owner.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error(ERROR_MESSAGES.TRIP.FORBIDDEN_MANAGE_MEMBERS);
    }

    // 2. Impedir expulsar al creador del viaje
    if (trip.owner.toString() === targetUserId) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.TRIP.FORBIDDEN_REMOVE_OWNER);
    }

    // 3. Verificar que el usuario objetivo pertenece al viaje
    const isMember = trip.members.some(
      (m) => m.user.toString() === targetUserId
    );
    if (!isMember) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_MEMBER);
    }

    // 4. Calcular balances del viaje para verificar que el miembro tiene saldo 0
    const [expenses, settlements] = await Promise.all([
      Expense.find({ trip: trip._id, expenseType: 'shared' }),
      Settlement.find({ trip: trip._id }),
    ]);

    const { memberBalances } = calculateTripBalances({
      members: trip.members,
      expenses,
      settlements,
    });

    const targetBalance = memberBalances.find(
      (b) => b.user._id.toString() === targetUserId
    );

    if (targetBalance && Math.abs(targetBalance.netBalance) > 0.01) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.TRIP.PENDING_SETTLEMENTS);
    }

    // 5. Eliminar al miembro de trip.members
    trip.members = trip.members.filter(
      (m) => m.user.toString() !== targetUserId
    );
    await trip.save();

    const populatedTrip = await trip.populate([
      { path: 'owner', select: 'name email phone' },
      { path: 'members.user', select: 'name email phone' },
    ]);

    res.json({
      message: 'Participante expulsado del viaje correctamente',
      trip: populatedTrip,
    });
  } catch (error) {
    next(error);
  }
};

export default removeTripMember;