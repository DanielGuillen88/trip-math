import Trip from '../../models/Trip.js';
import User from '../../models/User.js';
import Invitation from '../../models/Invitation.js';
import {
  ERROR_MESSAGES,
  normalizePhone,
  isValidPhone,
} from '@trip-math/com';

// @desc    Enviar invitación a un viaje por número de teléfono
// @route   POST /api/invitations
// @access  Private (solo owner del viaje)
const sendInvitation = async (req, res, next) => {
  try {
    const { tripId, phone } = req.body;

    if (!tripId) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.TRIP.INVALID_ID);
    }

    if (!phone || !phone.trim()) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.INVITATION.MEMBER_PHONE_REQUIRED);
    }

    const normalizedPhone = normalizePhone(phone);
    if (!isValidPhone(normalizedPhone)) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.AUTH.INVALID_PHONE);
    }

    // 1. Verificar que el viaje existe y que quien invita es el owner
    const trip = await Trip.findById(tripId);
    if (!trip) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_FOUND);
    }

    if (trip.owner.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error(ERROR_MESSAGES.TRIP.FORBIDDEN_MANAGE_MEMBERS);
    }

    // 2. Evitar auto-invitación
    if (req.user.phone === normalizedPhone) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.INVITATION.CANNOT_INVITE_SELF);
    }

    // 3. Comprobar que el usuario existe en Trip Math
    const targetUser = await User.findOne({ phone: normalizedPhone });

    if (!targetUser) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.INVITATION.USER_NOT_REGISTERED);
    }

    // 4. Comprobar que no sea ya miembro del viaje
    const alreadyMember = trip.members.some(
      (m) => m.user.toString() === targetUser._id.toString()
    );
    if (alreadyMember) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.INVITATION.ALREADY_MEMBER);
    }

    // 5. Comprobar que no tenga ya una invitación pendiente para este viaje
    const existingPending = await Invitation.findOne({
      trip: trip._id,
      invitedUser: targetUser._id,
      status: 'pending',
    });

    if (existingPending) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.INVITATION.PENDING_INVITATION);
    }

    // 6. Crear la invitación vinculada directamente a targetUser._id
    const invitation = await Invitation.create({
      trip: trip._id,
      invitedBy: req.user._id,
      invitedUser: targetUser._id,
      invitedPhone: normalizedPhone,
    });

    const populatedInvitation = await invitation.populate([
      { path: 'trip', select: 'title destination startDate endDate' },
      { path: 'invitedBy', select: 'name phone' },
      { path: 'invitedUser', select: 'name phone' },
    ]);

    res.status(201).json(populatedInvitation);
  } catch (error) {
    next(error);
  }
};

export default sendInvitation;