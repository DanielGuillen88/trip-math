import Trip from '../../models/Trip.js';
import Settlement from '../../models/Settlement.js';
import { ERROR_MESSAGES } from '@trip-math/com';

// @desc    Eliminar / revertir una liquidación registrada
// @route   DELETE /api/settlements/:id
// @access  Private (implicados en el pago u owner del viaje)
const deleteSettlement = async (req, res, next) => {
  try {
    const settlement = await Settlement.findById(req.params.id);
    if (!settlement) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.SETTLEMENT.NOT_FOUND);
    }

    const trip = await Trip.findById(settlement.trip);
    if (!trip) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_FOUND);
    }

    const userId = req.user._id.toString();
    const isAllowed =
      settlement.createdBy.toString() === userId ||
      settlement.from.toString() === userId ||
      settlement.to.toString() === userId ||
      trip.owner.toString() === userId;

    if (!isAllowed) {
      res.status(403);
      throw new Error(ERROR_MESSAGES.SETTLEMENT.FORBIDDEN_ACTION);
    }

    await settlement.deleteOne();

    res.json({ message: 'Liquidación revertida correctamente', _id: settlement._id });
  } catch (error) {
    next(error);
  }
};

export default deleteSettlement;