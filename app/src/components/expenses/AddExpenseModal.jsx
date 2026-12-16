import { useState, useEffect, useRef } from 'react';
import { X, Receipt, Wallet, Calendar, Tag, Globe, Lock, Users, AlertCircle, Check, FileText, Pencil } from 'lucide-react';
import { getTodayLocal, toDateInput, EXPENSE_CATEGORIES, ERROR_MESSAGES } from '@trip-math/com';
import { apiRequest } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';

const buildInitialForm = (members, currentUserId, expenseToEdit = null) => {
  const memberIds = members.map((m) => (m.user || m)._id);
  const initialExact = {};
  memberIds.forEach((id) => {
    initialExact[id] = '';
  });

  if (expenseToEdit) {
    const existingSplits = expenseToEdit.splits || [];
    existingSplits.forEach((s) => {
      const uid = s.user?._id || s.user;
      if (uid) {
        initialExact[uid] = String(s.amount ?? '');
      }
    });

    const splitUserIds = existingSplits
      .map((s) => s.user?._id || s.user)
      .filter(Boolean);

    return {
      title: expenseToEdit.title || '',
      amount: String(expenseToEdit.amount ?? ''),
      category: expenseToEdit.category || 'Otros',
      date: expenseToEdit.date ? toDateInput(expenseToEdit.date) : getTodayLocal(),
      expenseType: expenseToEdit.expenseType || 'personal',
      paidBy:
        expenseToEdit.paidBy?._id ||
        expenseToEdit.paidBy ||
        currentUserId ||
        memberIds[0] ||
        '',
      splitType: expenseToEdit.splitType || 'equal',
      selectedMembers: splitUserIds.length > 0 ? splitUserIds : memberIds,
      exactAmounts: initialExact,
      notes: expenseToEdit.notes || '',
    };
  }

  return {
    title: '',
    amount: '',
    category: 'Otros',
    date: getTodayLocal(),
    expenseType: 'personal',
    paidBy: currentUserId || memberIds[0] || '',
    splitType: 'equal',
    selectedMembers: memberIds,
    exactAmounts: initialExact,
    notes: '',
  };
};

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

  const hasUnsavedChanges =
    formData.title !== initialData.title ||
    String(formData.amount) !== String(initialData.amount) ||
    formData.category !== initialData.category ||
    formData.date !== initialData.date ||
    formData.expenseType !== initialData.expenseType ||
    formData.paidBy !== initialData.paidBy ||
    formData.splitType !== initialData.splitType ||
    formData.notes !== initialData.notes ||
    JSON.stringify(formData.selectedMembers) !== JSON.stringify(initialData.selectedMembers) ||
    JSON.stringify(formData.exactAmounts) !== JSON.stringify(initialData.exactAmounts);

  const handleRequestClose = () => {
    if (submitting) return;
    if (hasUnsavedChanges) {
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
    if (confirmDiscard) setConfirmDiscard(false);

    setFormData((prev) => ({
      ...prev,
      [name]: name === 'date' && !value ? getTodayLocal() : value,
    }));
  };

  const toggleParticipant = (memberId) => {
    if (confirmDiscard) setConfirmDiscard(false);
    setFormData((prev) => {
      const exists = prev.selectedMembers.includes(memberId);
      const updated = exists
        ? prev.selectedMembers.filter((id) => id !== memberId)
        : [...prev.selectedMembers, memberId];
      return { ...prev, selectedMembers: updated };
    });
  };

  const handleExactChange = (memberId, value) => {
    if (confirmDiscard) setConfirmDiscard(false);
    setFormData((prev) => ({
      ...prev,
      exactAmounts: {
        ...prev.exactAmounts,
        [memberId]: value,
      },
    }));
  };

  const totalAmount = Number(formData.amount) || 0;
  const equalShare =
    formData.selectedMembers.length > 0
      ? totalAmount / formData.selectedMembers.length
      : 0;

  const exactSum = normalizedMembers.reduce(
    (sum, m) => sum + (Number(formData.exactAmounts[m._id]) || 0),
    0
  );
  const exactDiff = Number((totalAmount - exactSum).toFixed(2));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.title.trim()) {
      setError(ERROR_MESSAGES.EXPENSE.INVALID_TITLE);
      return;
    }

    if (Number.isNaN(totalAmount) || totalAmount <= 0) {
      setError(ERROR_MESSAGES.EXPENSE.INVALID_AMOUNT);
      return;
    }

    const payload = {
      tripId,
      title: formData.title.trim(),
      amount: Number(totalAmount.toFixed(2)),
      category: formData.category,
      expenseType: formData.expenseType,
      date: formData.date || getTodayLocal(),
      notes: formData.notes.trim(),
    };

    if (formData.expenseType === 'personal') {
      payload.paidBy = user?._id;
      payload.splitType = 'exact';
      payload.splits = [{ user: user?._id, amount: payload.amount }];
    } else {
      payload.paidBy = formData.paidBy;
      payload.splitType = formData.splitType;

      if (formData.splitType === 'equal') {
        if (formData.selectedMembers.length === 0) {
          setError('Selecciona al menos un participante para dividir el gasto.');
          return;
        }
        payload.participants = formData.selectedMembers;
      } else {
        const splits = normalizedMembers
          .map((m) => ({
            user: m._id,
            amount: Number((Number(formData.exactAmounts[m._id]) || 0).toFixed(2)),
          }))
          .filter((s) => s.amount > 0);

        if (splits.length === 0) {
          setError('Indica al menos un importe mayor que 0.');
          return;
        }

        if (Math.abs(exactDiff) > 0.01) {
          setError(
            `La suma de los importes (${exactSum.toFixed(2)} ${currency}) no coincide con el total (${totalAmount.toFixed(2)} ${currency}).`
          );
          return;
        }

        payload.splits = splits;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = isEditing ? `/expenses/${expenseToEdit._id}` : '/expenses';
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
          {/* Selector de tipo: Personal vs Compartido */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-base-200 rounded-xl">
            <button
              type="button"
              onClick={() => {
                if (confirmDiscard) setConfirmDiscard(false);
                setFormData((prev) => ({ ...prev, expenseType: 'personal' }));
              }}
              disabled={submitting}
              className={`btn btn-sm border-0 gap-1.5 ${
                formData.expenseType === 'personal'
                  ? 'btn-primary shadow-sm'
                  : 'btn-ghost text-base-content/70'
              }`}
            >
              <Lock className="w-4 h-4" />
              Personal
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirmDiscard) setConfirmDiscard(false);
                setFormData((prev) => ({ ...prev, expenseType: 'shared' }));
              }}
              disabled={submitting}
              className={`btn btn-sm border-0 gap-1.5 ${
                formData.expenseType === 'shared'
                  ? 'btn-primary shadow-sm'
                  : 'btn-ghost text-base-content/70'
              }`}
            >
              <Globe className="w-4 h-4" />
              Compartido
            </button>
          </div>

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
                <span className="label-text font-medium">Importe ({currency}) *</span>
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
            <div className="space-y-3 pt-2 border-t border-base-200">
              <label className="form-control w-full">
                <div className="label py-1">
                  <span className="label-text font-medium">Pagado por</span>
                </div>
                <select
                  name="paidBy"
                  className="select select-bordered select-sm w-full"
                  value={formData.paidBy}
                  onChange={handleChange}
                  disabled={submitting}
                >
                  {normalizedMembers.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name} {m._id === user?._id ? '(Tú)' : ''}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="label-text font-medium flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-primary" />
                    Dividir entre
                  </span>
                  <div className="join">
                    <button
                      type="button"
                      onClick={() => {
                        if (confirmDiscard) setConfirmDiscard(false);
                        setFormData((prev) => ({ ...prev, splitType: 'equal' }));
                      }}
                      className={`btn btn-xs join-item ${
                        formData.splitType === 'equal' ? 'btn-primary' : 'btn-ghost'
                      }`}
                    >
                      Partes iguales
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirmDiscard) setConfirmDiscard(false);
                        setFormData((prev) => ({ ...prev, splitType: 'exact' }));
                      }}
                      className={`btn btn-xs join-item ${
                        formData.splitType === 'exact' ? 'btn-primary' : 'btn-ghost'
                      }`}
                    >
                      Importes exactos
                    </button>
                  </div>
                </div>

                {formData.splitType === 'equal' ? (
                  <div className="bg-base-200/60 rounded-xl p-2.5 space-y-1.5 max-h-44 overflow-y-auto">
                    {normalizedMembers.map((m) => {
                      const isChecked = formData.selectedMembers.includes(m._id);
                      return (
                        <button
                          key={m._id}
                          type="button"
                          onClick={() => toggleParticipant(m._id)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
                            isChecked
                              ? 'bg-base-100 shadow-xs font-medium'
                              : 'opacity-60 hover:opacity-90'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border ${
                                isChecked
                                  ? 'bg-primary border-primary text-primary-content'
                                  : 'border-base-content/30'
                              }`}
                            >
                              {isChecked && <Check className="w-3 h-3" />}
                            </span>
                            {m.name}
                          </span>
                          <span className="text-xs font-semibold text-primary">
                            {isChecked
                              ? `${equalShare.toFixed(2)} ${currency}`
                              : `0.00 ${currency}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-base-200/60 rounded-xl p-2.5 space-y-2 max-h-48 overflow-y-auto">
                    {normalizedMembers.map((m) => (
                      <div
                        key={m._id}
                        className="flex items-center justify-between gap-3 bg-base-100 px-3 py-1.5 rounded-lg"
                      >
                        <span className="text-sm font-medium truncate">{m.name}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="0.00"
                            className="input input-bordered input-xs w-24 text-right"
                            value={formData.exactAmounts[m._id] ?? ''}
                            onChange={(e) => handleExactChange(m._id, e.target.value)}
                            disabled={submitting}
                          />
                          <span className="text-xs text-base-content/60">{currency}</span>
                        </div>
                      </div>
                    ))}

                    <div className="flex items-center justify-between text-xs px-1 pt-1">
                      <span className="text-base-content/70">
                        Asignado: <strong>{exactSum.toFixed(2)} {currency}</strong>
                      </span>
                      <span
                        className={`font-semibold ${
                          Math.abs(exactDiff) <= 0.01
                            ? 'text-success'
                            : exactDiff > 0
                            ? 'text-warning'
                            : 'text-error'
                        }`}
                      >
                        {Math.abs(exactDiff) <= 0.01
                          ? 'Cuadrado'
                          : exactDiff > 0
                          ? `Faltan ${exactDiff.toFixed(2)} ${currency}`
                          : `Sobran ${Math.abs(exactDiff).toFixed(2)} ${currency}`}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-base-content/70 bg-base-200/70 p-3 rounded-xl">
              Este gasto es privado: solo tú podrás verlo y no afectará a los balances ni al presupuesto compartido del grupo.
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

          {/* Barra inferior con confirmación inline al descartar */}
          {confirmDiscard ? (
            <div className="pt-4 mt-2 border-t border-warning/30 flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-warning">
                ¿Descartar los cambios?
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmDiscard(false)}
                  className="btn btn-sm btn-ghost"
                >
                  Seguir editando
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="btn btn-sm btn-warning"
                >
                  Sí, salir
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
              <button
                type="submit"
                disabled={submitting}
                className={`btn ${isEditing ? 'btn-warning' : 'btn-primary'}`}
              >
                {submitting ? (
                  <span className="loading loading-spinner loading-sm" />
                ) : isEditing ? (
                  'Guardar cambios'
                ) : (
                  'Guardar gasto'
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
