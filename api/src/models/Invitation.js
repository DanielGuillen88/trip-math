import mongoose from 'mongoose';
import { INVITATION_STATUS, normalizePhone, PHONE_REGEX, ERROR_MESSAGES } from '@trip-math/com';

const invitationSchema = new mongoose.Schema(
  {
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    invitedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    invitedPhone: {
      type: String,
      required: [true, ERROR_MESSAGES.INVITATION.MEMBER_PHONE_REQUIRED],
      trim: true,
      set: normalizePhone,
      match: [PHONE_REGEX, ERROR_MESSAGES.AUTH.INVALID_PHONE],
    },
    status: {
      type: String,
      enum: INVITATION_STATUS || ['pending', 'accepted', 'rejected'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

// una invitación pendiente por viaje y usuario
invitationSchema.index(
  { trip: 1, invitedPhone: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);

export default mongoose.model('Invitation', invitationSchema);