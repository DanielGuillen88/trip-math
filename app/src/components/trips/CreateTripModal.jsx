import { useState, useEffect, useRef } from 'react';
import { X, Compass, MapPin, Calendar, Wallet, FileText, AlertCircle } from 'lucide-react';
import { apiRequest } from '../../services/api.js';
import { getTodayLocal, toDateInput } from '../../utils/date.js';
import { isValidDateRange, normalizeDateRange, isValidBudget, ERROR_MESSAGES } from '@trip-math/com';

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
  const [formData, setFormData] = useState(() => getInitialForm(tripToEdit));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const dialogRef = useRef(null);
  const isEditing = Boolean(tripToEdit);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      setFormData(getInitialForm(tripToEdit));
      setError('');
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen, tripToEdit]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        const today = getTodayLocal();

        setFormData((prev) => {
            const updated = { ...prev, [name]: value };

            // Si el usuario borra la fecha de salida, igualamos con la de vuelta (o hoy)
            if (name === 'startDate' && !value) {
            updated.startDate = updated.endDate || today;
            }

            // Si el usuario borra la fecha de vuelta, igualamos con la de salida (o hoy)
            if (name === 'endDate' && !value) {
            updated.endDate = updated.startDate || today;
            }

            // Si adelanta la fecha de salida por encima de la de vuelta, arrastramos la de vuelta
            if (name === 'startDate' && value && updated.endDate && value > updated.endDate) {
            updated.endDate = value;
            }

            // Bloquea decimales y signos negativos en el presupuesto mientras escribe
            if (name === 'budget' && value !== '' && !/^\d+$/.test(value)) {
                return;
            }

            return updated;
        });
    };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.title.trim()) {
        setError(ERROR_MESSAGES.TRIP.TITLE_REQUIRED);
        return;
    }
    if (!formData.destination.trim()) {
        setError(ERROR_MESSAGES.TRIP.DESTINATION_REQUIRED);
        return;
    }

    if (!isValidBudget(formData.budget)) {
        setError(ERROR_MESSAGES.TRIP.INVALID_BUDGET);
        return;
    }

    const { startDate, endDate } = normalizeDateRange(
        formData.startDate,
        formData.endDate,
        getTodayLocal()
    );

    if (!isValidDateRange(startDate, endDate)) {
        setError(ERROR_MESSAGES.TRIP.INVALID_DATES);
        return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: formData.title.trim(),
        destination: formData.destination.trim(),
        description: formData.description.trim(),
        budget: Number(formData.budget),
        currency: formData.currency,
        ...(formData.startDate && { startDate: formData.startDate }),
        ...(formData.endDate && { endDate: formData.endDate }),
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

      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog ref={dialogRef} className="modal modal-bottom sm:modal-middle" onClose={onClose}>
      <div className="modal-box max-w-lg">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-xl flex items-center gap-2">
            <Compass className="w-5 h-5 text-primary" />
            {isEditing ? 'Editar Viaje' : 'Nuevo Viaje'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="btn btn-sm btn-circle btn-ghost"
            aria-label="Cerrar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div role="alert" className="alert alert-error text-lg py-2 mb-4">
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

          <div className="modal-action pt-2">
            <button
              type="button"
              onClick={onClose}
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
        </form>
      </div>

      <form method="dialog" className="modal-backdrop">
        <button type="button" onClick={onClose} disabled={submitting}>
          cerrar
        </button>
      </form>
    </dialog>
  );
};