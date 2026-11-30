import Trip from '../../models/Trip.js';
import { ERROR_MESSAGES } from '@trip-math/com';

// @desc    Actualizar un viaje (solo el creador)
// @route   PUT /api/trips/:id
// @access  Private
const updateTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id);

    // 1. Verificar que el viaje existe
    if (!trip) {
      res.status(404);
      throw new Error(ERROR_MESSAGES.TRIP.NOT_FOUND);
    }

    // 2. Verificar que quien edita es el creador (owner)
    if (trip.owner.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error(ERROR_MESSAGES.TRIP.FORBIDDEN_EDIT);
    }

    // 3. Extraer los campos enviados en la petición
    const { title, destination, description, startDate, endDate, budget, currency } = req.body;

    if (title !== undefined) {
      if (!title.trim()) {
        res.status(400);
        throw new Error(ERROR_MESSAGES.TRIP.TITLE_REQUIRED);
      }
      trip.title = title.trim();
    }

    if (destination !== undefined) {
      if (!destination.trim()) {
        res.status(400);
        throw new Error(ERROR_MESSAGES.TRIP.DESTINATION_REQUIRED);
      }
      trip.destination = destination.trim();
    }

    if (budget !== undefined) {
      if (typeof budget !== 'number' || Number.isNaN(budget) || budget < 0) {
        res.status(400);
        throw new Error(ERROR_MESSAGES.TRIP.INVALID_BUDGET);
      }
      trip.budget = budget;
    }

    if (description !== undefined) trip.description = description.trim();
    if (startDate !== undefined) trip.startDate = startDate;
    if (endDate !== undefined) trip.endDate = endDate;

    if (trip.startDate && trip.endDate && new Date(trip.endDate) < new Date(trip.startDate)) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.TRIP.INVALID_DATES);
    }

    if (currency !== undefined) trip.currency = currency.toUpperCase().trim();

    await trip.save();

    const populatedTrip = await trip.populate([
      { path: 'owner', select: 'name email phone' },
      { path: 'members.user', select: 'name email phone' },
    ]);

    res.json(populatedTrip);
  } catch (error) {
    next(error);
  }
};

export default updateTrip;