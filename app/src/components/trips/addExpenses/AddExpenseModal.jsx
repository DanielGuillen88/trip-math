import { useState, useEffect, useRef } from 'react';
import { X, Receipt, Wallet, Calendar, Tag, AlertCircle, FileText, Pencil } from 'lucide-react';
import { getTodayLocal, EXPENSE_CATEGORIES } from '@trip-math/com';
import { apiRequest } from '../../../services/api.js';
import { useAuth } from '../../../context/AuthContext.jsx';
import { buildInitialForm, hasExpenseChanges, buildExpensePayload, ExpenseTypeToggle, ExpenseSharedSplit, ExpenseModalFooter } from './index.js';

export const AddExpenseModal = ({
  isOpen,
  onClose,
  tripId,
  members = [],
  currency = 'EUR',
  onExpenseSaved,
  expenseToEdit = null,
}) => {
  const { user } = useAuth();
  const dialogRef = useRef(null);
  const isEditing = Boolean(expenseToEdit);

  const normalizedMembers = members.map((m) => m.user || m);

  const [initialData, setInitialData] = useState(() =>
    buildInitialForm(normalizedMembers, user?._id, expenseToEdit)
  );
  const [formData, setFormData] = useState(() =>
    buildInitialForm(normalizedMembers, user?._id, expenseToEdit)
  );
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      const fresh = buildInitialForm(
        members.map((m) => m.user || m),
        user?._id,
        expenseToEdit
      );
      setInitialData(fresh);
      setFormData(fresh);
      setError('');
      setConfirmDiscard(false);
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen, members, user?._id, expenseToEdit]);

  const clearConfirm = () => {
    if (confirmDiscard) setConfirmDiscard(false);
  };

  const handleRequestClose = () => {
    if (submitting) return;
    if (hasExpenseChanges(formData, initialData)) {
      setConfirmDiscard(true);
      return;
    }
    onClose();
  };

  const handleDialogCancel = (e) => {
    e.preventDefault();
    handleRequestClose();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    clearConfirm();

    setFormData((prev) => ({
      ...prev,
      [name]: name === 'date' && !value ? getTodayLocal() : value,
    }));
  };

  const toggleParticipant = (memberId) => {
    clearConfirm();
    setFormData((prev) => {
      const exists = prev.selectedMembers.includes(memberId);
      const updated = exists
        ? prev.selectedMembers.filter((id) => id !== memberId)
        : [...prev.selectedMembers, memberId];
      return { ...prev, selectedMembers: updated };
    });
  };

  const handleExactChange = (memberId, value) => {
    clearConfirm();
    setFormData((prev) => ({
      ...prev,
      exactAmounts: {
        ...prev.exactAmounts,
        [memberId]: value,
      },
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const { payload, error: validationError } = buildExpensePayload({
      formData,
      tripId,
      userId: user?._id,
      normalizedMembers,
      currency,
    });

    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isEditing
        ? `/expenses/${expenseToEdit._id}`
        : '/expenses';
      const method = isEditing ? 'PUT' : 'POST';

      const savedExpense = await apiRequest(endpoint, {
        method,
        body: payload,
      });
      onExpenseSaved?.(savedExpense);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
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
            {isEditing ? (
              <>
                <Pencil className="w-5 h-5 text-warning" />
                Editar Gasto
              </>
            ) : (
              <>
                <Receipt className="w-5 h-5 text-primary" />
                Nuevo Gasto
              </>
            )}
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

        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          <ExpenseTypeToggle
            value={formData.expenseType}
            disabled={submitting}
            onChange={(expenseType) => {
              clearConfirm();
              setFormData((prev) => ({ ...prev, expenseType }));
            }}
          />

          {/* Concepto */}
          <label className="form-control w-full">
            <div className="label py-1">
              <span className="label-text font-medium">Concepto *</span>
            </div>
            <div className="input input-bordered flex items-center gap-2">
              <Receipt className="w-4 h-4 text-base-content/50" />
              <input
                type="text"
                name="title"
                placeholder="Ej. Cena en Trastevere, Entradas Coliseo..."
                className="grow"
                value={formData.title}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>
          </label>

          {/* Importe y Fecha */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="form-control w-full">
              <div className="label py-1">
                <span className="label-text font-medium">
                  Importe ({currency}) *
                </span>
              </div>
              <div className="input input-bordered flex items-center gap-2">
                <Wallet className="w-4 h-4 text-base-content/50" />
                <input
                  type="number"
                  name="amount"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  className="grow"
                  value={formData.amount}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
            </label>

            <label className="form-control w-full">
              <div className="label py-1">
                <span className="label-text font-medium">Fecha</span>
              </div>
              <div className="input input-bordered flex items-center gap-2">
                <Calendar className="w-4 h-4 text-base-content/50 shrink-0" />
                <input
                  type="date"
                  name="date"
                  className="grow text-sm"
                  value={formData.date}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
            </label>
          </div>

          {/* Categoría */}
          <label className="form-control w-full">
            <div className="label py-1">
              <span className="label-text font-medium">Categoría</span>
            </div>
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-base-content/50 shrink-0" />
              <select
                name="category"
                className="select select-bordered w-full"
                value={formData.category}
                onChange={handleChange}
                disabled={submitting}
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </label>

          {/* Opciones exclusivas de gasto compartido */}
          {formData.expenseType === 'shared' ? (
            <ExpenseSharedSplit
              formData={formData}
              normalizedMembers={normalizedMembers}
              currentUserId={user?._id}
              currency={currency}
              submitting={submitting}
              onChange={handleChange}
              onSplitTypeChange={(splitType) => {
                clearConfirm();
                setFormData((prev) => ({ ...prev, splitType }));
              }}
              onToggleParticipant={toggleParticipant}
              onExactChange={handleExactChange}
            />
          ) : (
            <p className="text-xs text-base-content/70 bg-base-200/70 p-3 rounded-xl">
              Este gasto es privado: solo tú podrás verlo y no afectará a los
              balances ni al presupuesto compartido del grupo.
            </p>
          )}

          {/* Notas opcionales */}
          <label className="form-control w-full">
            <div className="label py-1">
              <span className="label-text font-medium">Notas (opcional)</span>
            </div>
            <div className="input input-bordered flex items-center gap-2">
              <FileText className="w-4 h-4 text-base-content/50 shrink-0" />
              <input
                type="text"
                name="notes"
                placeholder="Detalle adicional..."
                className="grow text-sm"
                value={formData.notes}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>
          </label>

          <ExpenseModalFooter
            confirmDiscard={confirmDiscard}
            isEditing={isEditing}
            submitting={submitting}
            onCancelDiscard={() => setConfirmDiscard(false)}
            onConfirmDiscard={onClose}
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