import Invitation from '../../models/Invitation.js';
import Trip from '../../models/Trip.js';
import { ERROR_MESSAGES } from '@trip-math/com';

// @desc    Aceptar o rechazar una invitación pendiente
// @route   PATCH /api/invitations/:id/respond
// @access  Private (usuario invitado)
const respondInvitation = async (req, res, next) => {
  try {
    const { action } = req.body; // 'accept' | 'reject'

    if (!['accept', 'reject'].includes(action)) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.INVITATION.FORBIDDEN_ACTION);
    }

    const invitation = await Invitation.findById(req.params.id);

    if (!invitation || invitation.status !== 'pending') {
      res.status(404);
      throw new Error(ERROR_MESSAGES.INVITATION.NOT_FOUND);
    }

    // Verificar que la invitación pertenece al usuario conectado
    if (invitation.invitedUser.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error(ERROR_MESSAGES.INVITATION.FORBIDDEN_ACTION);
    }

    if (action === 'reject') {
      invitation.status = 'rejected';
      invitation.invitedUser = req.user._id;
      await invitation.save();

      return res.json({ message: 'Invitación rechazada', invitation });
    }

    // Si acepta: verificar viaje y añadirlo como 'member' si aún no está dentro
    const trip = await Trip.findById(invitation.trip);
    if (!trip) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_FOUND);
    }

    const alreadyMember = trip.members.some(
      (m) => m.user.toString() === req.user._id.toString()
    );

    if (!alreadyMember) {
      trip.members.push({ user: req.user._id, role: 'member' });
      await trip.save();
    }

    invitation.status = 'accepted';
    invitation.invitedUser = req.user._id;
    await invitation.save();

    res.json({
      message: 'Invitación aceptada, ya formas parte del viaje',
      invitation,
      tripId: trip._id,
    });
  } catch (error) {
    next(error);
  }
};

export default respondInvitation;