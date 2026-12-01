import Invitation from '../../models/Invitation.js';
import Trip from '../../models/Trip.js';
import { ERROR_MESSAGES } from '@trip-math/com';

// @desc    Cancelar una invitación pendiente (solo owner del viaje)
// @route   DELETE /api/invitations/:id
// @access  Private
const cancelInvitation = async (req, res, next) => {
  try {
    const invitation = await Invitation.findById(req.params.id);

    if (!invitation || invitation.status !== 'pending') {
      res.status(404);
      throw new Error(ERROR_MESSAGES.INVITATION.NOT_FOUND);
    }

    const trip = await Trip.findById(invitation.trip);
    if (!trip) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_FOUND);
    }

    if (trip.owner.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error(ERROR_MESSAGES.INVITATION.FORBIDDEN_ACTION);
    }

    await invitation.deleteOne();

    res.json({ message: 'Invitación cancelada', _id: invitation._id });
  } catch (error) {
    next(error);
  }
};

export default cancelInvitation;