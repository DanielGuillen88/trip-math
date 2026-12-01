import Invitation from '../../models/Invitation.js';

// @desc    Listar las invitaciones pendientes recibidas por el usuario conectado
// @route   GET /api/invitations/me
// @access  Private
const getMyInvitations = async (req, res, next) => {
  try {
    const invitations = await Invitation.find({
  invitedUser: req.user._id,
  status: 'pending',
  })
  .populate('trip', 'title destination startDate endDate budget currency')
  .populate('invitedBy', 'name email phone')
  .sort({ createdAt: -1 });

    res.json(invitations);
  } catch (error) {
    next(error);
  }
};

export default getMyInvitations;