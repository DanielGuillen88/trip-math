import Trip from '../../models/Trip.js';
import Invitation from '../../models/Invitation.js';
import Expense from '../../models/Expense.js';
import Settlement from '../../models/Settlement.js';
import { ERROR_MESSAGES } from '@trip-math/com';

// @desc    Eliminar un viaje (solo el creador)
// @route   DELETE /api/trips/:id
// @access  Private
const deleteTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_FOUND);
    }

    if (trip.owner.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error(ERROR_MESSAGES.TRIP.FORBIDDEN_DELETE);
    }

    // para no dejar documentos huérfanos en MongoDB al eliminar un viaje
    await Promise.all([
      Invitation.deleteMany({ trip: trip._id }),
      Expense.deleteMany({ trip: trip._id }),
      Settlement.deleteMany({ trip: trip._id }),
    ]);

    await trip.deleteOne();

    res.json({ message: 'Viaje eliminado correctamente', _id: trip._id });
  } catch (error) {
    next(error);
  }
};

export default deleteTrip;