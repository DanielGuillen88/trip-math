import Trip from '../../models/Trip.js';
import { ERROR_MESSAGES, isValidString, isValidBudget, toDateInput, isValidDateRange, normalizeDateRange, getTodayLocal } from '@trip-math/com';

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
      if (!isValidString(title)) {
        res.status(400);
        throw new Error(ERROR_MESSAGES.TRIP.TITLE_REQUIRED);
      }
      trip.title = title.trim();
    }

    if (destination !== undefined) {
      if (!isValidString(destination)) {
        res.status(400);
        throw new Error(ERROR_MESSAGES.TRIP.DESTINATION_REQUIRED);
      }
      trip.destination = destination.trim();
    }
    if (description !== undefined) {
      if (description !== null && typeof description !== 'string') {
        res.status(400);
        throw new Error(ERROR_MESSAGES.TRIP.INVALID_DESCRIPTION);
      }

      trip.description = description?.trim() ?? '';
    }

    if (budget !== undefined) {
      if (!isValidBudget(budget)) {
        res.status(400);
        throw new Error(ERROR_MESSAGES.TRIP.INVALID_BUDGET);
      }
      trip.budget = Number(budget);
    }

    if (currency !== undefined) {
      trip.currency = currency;
    }

    // Normalizar y validar fechas si se modifica alguna de ellas
    if (startDate !== undefined || endDate !== undefined) {
      const currentStart = toDateInput(trip.startDate);
      const currentEnd = toDateInput(trip.endDate);

      const {
        startDate: normalizedStartDate,
        endDate: normalizedEndDate
      } = normalizeDateRange(
        startDate !== undefined ? startDate : currentStart,
        endDate !== undefined ? endDate : currentEnd,
        currentStart || currentEnd || getTodayLocal()
      );

      if (!isValidDateRange(normalizedStartDate, normalizedEndDate)) {
        res.status(400);
        throw new Error(ERROR_MESSAGES.TRIP.INVALID_DATES);
      }

      trip.startDate = normalizedStartDate;
      trip.endDate = normalizedEndDate;
    }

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