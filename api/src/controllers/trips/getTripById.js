import Trip from '../../models/Trip.js';
import { ERROR_MESSAGES } from '@trip-math/com';

// @desc    Obtener el detalle de un viaje por su ID
// @route   GET /api/trips/:id
// @access  Private
const getTripById = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id)
      .populate('owner', 'name email phone')
      .populate('members.user', 'name email phone');

    if (!trip) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_FOUND);
    }

    const isMember = trip.members.some(
      (member) => member.user._id.toString() === req.user._id.toString()
    );

    if (!isMember) {
      res.status(403);
      throw new Error(ERROR_MESSAGES.TRIP.FORBIDDEN_ACCESS);
    }

    res.json(trip);
  } catch (error) {
    next(error);
  }
};

export default getTripById;