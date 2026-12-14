import Trip from '../../models/Trip.js';
import { ERROR_MESSAGES, isValidString, isValidBudget, isValidDateRange, normalizeDateRange, getTodayLocal } from '@trip-math/com';

// @desc    Crear un nuevo viaje
// @route   POST /api/trips
// @access  Private
const createTrip = async (req, res, next) => {
  try {
    const { title, destination, description, startDate, endDate, budget, currency } = req.body;

    // 1. Validar campos obligatorios (título y destino)
    if (!isValidString(title) || !isValidString(destination)) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.TRIP.MISSING_FIELDS);
    }

    // 2. Validar presupuesto si se envía
    if (!isValidBudget(budget)) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.TRIP.INVALID_BUDGET);
    }


    // 3. Normalizar fechas: si falta una de las dos, se completa con la otra; si faltan ambas, se deja HOY
    const { startDate: normalizedStartDate, endDate: normalizedEndDate } = normalizeDateRange(startDate, endDate, getTodayLocal());

    // 4. Validar coherencia de fechas si se envían ambas
    if (!isValidDateRange(normalizedStartDate, normalizedEndDate)) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.TRIP.INVALID_DATES);
    }

    const trip = await Trip.create({
      title: title.trim(),
      destination: destination.trim(),
      description: description?.trim() || '',
      startDate: normalizedStartDate,
      endDate: normalizedEndDate,
      budget: number(budget),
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