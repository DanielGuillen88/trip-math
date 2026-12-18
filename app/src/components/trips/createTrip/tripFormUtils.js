import { getTodayLocal, toDateInput, isValidDateRange, normalizeDateRange, isValidBudget, ERROR_MESSAGES } from '@trip-math/com';

// Inicia formulario de viaje
export const getInitialForm = (trip = null) => {
  const today = getTodayLocal();
  if (!trip) {
    return {
      title: '',
      destination: '',
      description: '',
      startDate: today,
      endDate: today,
      budget: '',
      currency: 'EUR',
    };
  }

  return {
    title: trip.title || '',
    destination: trip.destination || '',
    description: trip.description || '',
    startDate: toDateInput(trip.startDate, today),
    endDate: toDateInput(trip.endDate, today),
    budget: trip.budget ?? '',
    currency: trip.currency || 'EUR',
  };
};

// Comprueba si hay cambios en el formulario de viaje
export const hasTripChanges = (formData, initialData) =>
  formData.title !== initialData.title ||
  formData.destination !== initialData.destination ||
  formData.description !== initialData.description ||
  formData.startDate !== initialData.startDate ||
  formData.endDate !== initialData.endDate ||
  String(formData.budget) !== String(initialData.budget) ||
  formData.currency !== initialData.currency;
  
// Valida los campos del formulario de viaje
export const validateTripForm = (formData) => {
  if (!formData.title.trim()) {
    return ERROR_MESSAGES.TRIP.TITLE_REQUIRED;
  }
  if (!formData.destination.trim()) {
    return ERROR_MESSAGES.TRIP.DESTINATION_REQUIRED;
  }
  if (!isValidBudget(formData.budget)) {
    return ERROR_MESSAGES.TRIP.INVALID_BUDGET;
  }

  const { startDate, endDate } = normalizeDateRange(
    formData.startDate,
    formData.endDate,
    getTodayLocal()
  );

  if (!isValidDateRange(startDate, endDate)) {
    return ERROR_MESSAGES.TRIP.INVALID_DATES;
  }

  return null;
};
