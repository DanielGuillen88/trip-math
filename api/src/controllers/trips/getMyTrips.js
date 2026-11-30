import Trip from '../../models/Trip.js';

// @desc    Obtener todos los viajes en los que participa el usuario conectado
// @route   GET /api/trips
// @access  Private
const getMyTrips = async (req, res, next) => {
  try {
    const trips = await Trip.find({ 'members.user': req.user._id })
      .populate('owner', 'name email phone')
      .populate('members.user', 'name email phone')
      .sort({ createdAt: -1 });

    res.json(trips);
  } catch (error) {
    next(error);
  }
};

export default getMyTrips;