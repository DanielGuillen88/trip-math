import { useState, useEffect, useRef } from 'react';
import { X, Compass, MapPin, Calendar, Wallet, FileText, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../services/api.js';
import { getTodayLocal, toDateInput, isValidDateRange, normalizeDateRange, isValidBudget, ERROR_MESSAGES } from '@trip-math/com';

const getInitialForm = (trip = null) => {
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

export const CreateTripModal = ({
  isOpen,
  onClose,
  onTripCreated,
  onTripUpdated,
  tripToEdit = null,
}) => {
  const [initialData, setInitialData] = useState(() => getInitialForm(tripToEdit));
  const [formData, setFormData] = useState(() => getInitialForm(tripToEdit));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmStep, setConfirmStep] = useState(null);

  const dialogRef = useRef(null);
  const isEditing = Boolean(tripToEdit);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      const freshForm = getInitialForm(tripToEdit);
      setInitialData(freshForm);
      setFormData(freshForm);
      setError('');
      setConfirmStep(null);
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen, tripToEdit]);

  const hasUnsavedChanges =
    formData.title !== initialData.title ||
    formData.destination !== initialData.destination ||
    formData.description !== initialData.description ||
    formData.startDate !== initialData.startDate ||
    formData.endDate !== initialData.endDate ||
    String(formData.budget) !== String(initialData.budget) ||
    formData.currency !== initialData.currency;

  const handleRequestClose = () => {
    if (submitting) return;
    if (hasUnsavedChanges) {
      setConfirmStep('discard');
      return;
    }
    onClose();
  };

  const handleConfirmDiscard = () => {
    setConfirmStep(null);
    onClose();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const today = getTodayLocal();

    if (confirmStep) setConfirmStep(null);

    setFormData((prev) => {
      if (name === 'budget' && value !== '' && !/^\d+$/.test(value)) {
        return prev;
      }

      const updated = { ...prev, [name]: value };

      if (name === 'startDate' && !value) {
        updated.startDate = updated.endDate || today;
      }
      if (name === 'endDate' && !value) {
        updated.endDate = updated.startDate || today;
      }
      if (name === 'startDate' && value && updated.endDate && value > updated.endDate) {
        updated.endDate = value;
      }

      return updated;
    });
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      setError(ERROR_MESSAGES.TRIP.TITLE_REQUIRED);
      return false;
    }
    if (!formData.destination.trim()) {
      setError(ERROR_MESSAGES.TRIP.DESTINATION_REQUIRED);
      return false;
    }
    if (!isValidBudget(formData.budget)) {
      setError(ERROR_MESSAGES.TRIP.INVALID_BUDGET);
      return false;
    }

    const { startDate, endDate } = normalizeDateRange(
      formData.startDate,
      formData.endDate,
      getTodayLocal()
    );

    if (!isValidDateRange(startDate, endDate)) {
      setError(ERROR_MESSAGES.TRIP.INVALID_DATES);
      return false;
    }

    return true;
  };

  const executeSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      const { startDate, endDate } = normalizeDateRange(
        formData.startDate,
        formData.endDate,
        getTodayLocal()
      );

      const payload = {
        title: formData.title.trim(),
        destination: formData.destination.trim(),
        description: formData.description.trim(),
        budget: Number(formData.budget),
        currency: formData.currency,
        startDate,
        endDate,
      };

      if (isEditing) {
        const updatedTrip = await apiRequest(`/trips/${tripToEdit._id}`, {
          method: 'PUT',
          body: payload,
        });
        onTripUpdated?.(updatedTrip);
      } else {
        const createdTrip = await apiRequest('/trips', {
          method: 'POST',
          body: payload,
        });
        onTripCreated?.(createdTrip);
      }

      setConfirmStep(null);
      onClose();
    } catch (err) {
      setConfirmStep(null);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) return;

    if (isEditing) {
      setConfirmStep('save');
      return;
    }

    await executeSubmit();
  };

  const handleDialogCancel = (e) => {
    e.preventDefault();
    handleRequestClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal modal-bottom sm:modal-middle"
      onCancel={handleDialogCancel}
    >
      <div className="modal-box max-w-lg">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-xl flex items-center gap-2">
            <Compass className="w-5 h-5 text-primary" />
            {isEditing ? 'Editar Viaje' : 'Nuevo Viaje'}
          </h3>
          <button
            type="button"
            onClick={handleRequestClose}
            disabled={submitting}
            className="btn btn-sm btn-circle btn-ghost"
            aria-label="Cerrar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div role="alert" className="alert alert-error text-sm py-2 mb-4">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          <label className="form-control w-full">
            <div className="label">
              <span className="label-text font-medium">Título del viaje *</span>
            </div>
            <div className="input input-bordered flex items-center gap-2">
              <Compass className="w-4 h-4 text-base-content/50" />
              <input
                type="text"
                name="title"
                placeholder="Ej. Escapada a Roma"
                className="grow"
                value={formData.title}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>
          </label>

          <label className="form-control w-full">
            <div className="label">
              <span className="label-text font-medium">Destino *</span>
            </div>
            <div className="input input-bordered flex items-center gap-2">
              <MapPin className="w-4 h-4 text-base-content/50" />
              <input
                type="text"
                name="destination"
                placeholder="Ej. Roma, Italia"
                className="grow"
                value={formData.destination}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="form-control w-full">
              <div className="label">
                <span className="label-text font-medium">Fecha salida</span>
              </div>
              <div className="input input-bordered flex items-center gap-2">
                <Calendar className="w-4 h-4 text-base-content/50 shrink-0" />
                <input
                  type="date"
                  name="startDate"
                  className="grow text-sm"
                  value={formData.startDate}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
            </label>

            <label className="form-control w-full">
              <div className="label">
                <span className="label-text font-medium">Fecha vuelta</span>
              </div>
              <div className="input input-bordered flex items-center gap-2">
                <Calendar className="w-4 h-4 text-base-content/50 shrink-0" />
                <input
                  type="date"
                  name="endDate"
                  min={formData.startDate || undefined}
                  className="grow text-sm"
                  value={formData.endDate}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="form-control col-span-2">
              <div className="label">
                <span className="label-text font-medium">Presupuesto estimado</span>
              </div>
              <div className="input input-bordered flex items-center gap-2">
                <Wallet className="w-4 h-4 text-base-content/50" />
                <input
                  type="number"
                  name="budget"
                  min="1"
                  step="1"
                  placeholder="Ej. 500"
                  className="grow"
                  value={formData.budget}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
            </label>

            <label className="form-control col-span-1">
              <div className="label">
                <span className="label-text font-medium">Moneda</span>
              </div>
              <select
                name="currency"
                className="select select-bordered w-full"
                value={formData.currency}
                onChange={handleChange}
                disabled={submitting}
              >
                <option value="EUR">EUR (€)</option>
                <option value="USD">USD ($)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </label>
          </div>

          <label className="form-control w-full">
            <div className="label">
              <span className="label-text font-medium">Notas o descripción (opcional)</span>
            </div>
            <div className="relative">
              <FileText className="w-4 h-4 text-base-content/50 absolute left-3 top-3" />
              <textarea
                name="description"
                rows="2"
                placeholder="Vuelos, alojamiento, detalles del grupo..."
                className="textarea textarea-bordered w-full pl-9"
                value={formData.description}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>
          </label>

          {/* Barra inferior: botones normales o confirmación en la misma línea */}
          {confirmStep === 'discard' ? (
            <div className="pt-4 mt-2 border-t border-warning/30 flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-warning">
                ¿Salir sin guardar los cambios?
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmStep(null)}
                  className="btn btn-sm btn-ghost"
                >
                  Seguir editando
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDiscard}
                  className="btn btn-sm btn-warning"
                >
                  Salir sin guardar
                </button>
              </div>
            </div>
          ) : confirmStep === 'save' ? (
            <div className="pt-4 mt-2 border-t border-warning/30 flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-warning">
                ¿Guardar estos cambios?
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmStep(null)}
                  disabled={submitting}
                  className="btn btn-sm btn-ghost"
                >
                  No
                </button>
                <button
                  type="button"
                  onClick={executeSubmit}
                  disabled={submitting}
                  className="btn btn-sm btn-warning"
                >
                  {submitting ? (
                    <span className="loading loading-spinner loading-xs" />
                  ) : (
                    'Sí, guardar'
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="modal-action pt-2">
              <button
                type="button"
                onClick={handleRequestClose}
                disabled={submitting}
                className="btn btn-ghost"
              >
                Cancelar
              </button>
              <button type="submit" disabled={submitting} className="btn btn-primary">
                {submitting ? (
                  <span className="loading loading-spinner loading-sm" />
                ) : isEditing ? (
                  'Guardar cambios'
                ) : (
                  'Crear viaje'
                )}
              </button>
            </div>
          )}
        </form>
      </div>

      <form method="dialog" className="modal-backdrop">
        <button type="button" onClick={handleRequestClose} disabled={submitting}>
          cerrar
        </button>
      </form>
    </dialog>
  );
};