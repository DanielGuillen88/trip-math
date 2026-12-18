import { useState, useEffect, useRef } from 'react';
import { X, Compass, AlertCircle } from 'lucide-react';
import { getTodayLocal, normalizeDateRange } from '@trip-math/com';
import { apiRequest } from '../../../services/api.js';
import { getInitialForm, hasTripChanges, validateTripForm, TripFormFields, TripModalFooter } from './index.js';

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

  const handleRequestClose = () => {
    if (submitting) return;
    if (hasTripChanges(formData, initialData)) {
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

    const validationError = validateTripForm(formData);
    if (validationError) {
      setError(validationError);
      return;
    }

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
          
          <TripFormFields
            formData={formData}
            submitting={submitting}
            onChange={handleChange}
          />

          <TripModalFooter
            confirmStep={confirmStep}
            isEditing={isEditing}
            submitting={submitting}
            onCancelConfirm={() => setConfirmStep(null)}
            onConfirmDiscard={handleConfirmDiscard}
            onConfirmSave={executeSubmit}
            onRequestClose={handleRequestClose}
          />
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