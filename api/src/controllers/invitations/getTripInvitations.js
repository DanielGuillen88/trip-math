import Trip from '../../models/Trip.js';
import Invitation from '../../models/Invitation.js';
import { ERROR_MESSAGES } from '@trip-math/com';

// @desc    Listar invitaciones pendientes de un viaje concreto
// @route   GET /api/invitations/trip/:tripId
// @access  Private (miembros del viaje)
const getTripInvitations = async (req, res, next) => {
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

    const invitations = await Invitation.find({
      trip: trip._id,
      status: 'pending',
    })
      .populate('invitedBy', 'name phone')
      .populate('invitedUser', 'name phone')
      .sort({ createdAt: -1 });

    res.json(invitations);
  } catch (error) {
    next(error);
  }
};

export default getTripInvitations;