import Trip from '../../models/Trip.js';
import { ERROR_MESSAGES } from '@trip-math/com';

// @desc    Crear un nuevo viaje
// @route   POST /api/trips
// @access  Private
const createTrip = async (req, res, next) => {
  try {
    const { title, destination, description, startDate, endDate, budget, currency } = req.body;

    // 1. Validar campos obligatorios (título y destino)
    if (!title?.trim() || !destination?.trim()) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.TRIP.MISSING_FIELDS);
    }

    // 2. Validar presupuesto si se envía
    if (budget !== undefined && (typeof budget !== 'number' || Number.isNaN(budget) || budget < 0)) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.TRIP.INVALID_BUDGET);
    }

    // 3. Validar coherencia de fechas si se envían ambas
    if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.TRIP.INVALID_DATES);
    }

    const trip = await Trip.create({
      title: title.trim(),
      destination: destination.trim(),
      description: description?.trim() || '',
      startDate: startDate || null,
      endDate: endDate || null,
      budget: budget ?? 0,
      currency: currency || 'EUR',
      owner: req.user._id,
      members: [{ user: req.user._id, role: 'owner' }],
    });

    const populatedTrip = await trip.populate([
      { path: 'owner', select: 'name email phone' },
      { path: 'members.user', select: 'name email phone' },
    ]);

    res.status(201).json(populatedTrip);
  } catch (error) {
    next(error);
  }
};

export default createTrip;