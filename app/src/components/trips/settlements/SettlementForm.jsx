import { AlertCircle } from 'lucide-react';
import { PAYMENT_METHODS } from '@trip-math/com';

// Formulario para crear un nuevo pago entre miembros, validaciones y estados de error
export const SettlementForm = ({
  membersList,
  currency,
  currentUserId,
  isLockedFromBalance = false,
  formState,
  setFormState,
  error,
  saving,
  onSubmit,
  onCancel,
  onClear,
}) => {
  const updateField = (field, value) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  };

  // Quién paga siempre es el usuario logueado
  const fromValue = formState.from || currentUserId || '';

  return (
    <form
      onSubmit={onSubmit}
      className="card bg-base-100 shadow-sm border border-primary/30 p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-bold text-lg">Nuevo pago entre miembros</h3>
        {isLockedFromBalance && (
          <span className="badge badge-primary badge-outline badge-sm">
            Desde Balances
          </span>
        )}
      </div>

      {error && (
        <div className="alert alert-error text-sm py-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select
          aria-label="Quién paga"
          className="select select-bordered select-sm w-full"
          value={fromValue}
          disabled
        >
          {membersList.map((m) => {
            const u = m.user || m;
            return (
              <option key={u._id} value={u._id}>
                {u.name} {u._id === currentUserId ? '(Tú)' : ''}
              </option>
            );
          })}
        </select>

        <select
          aria-label="Quién recibe"
          className="select select-bordered select-sm w-full"
          value={formState.to}
          disabled={isLockedFromBalance}
          onChange={(e) => updateField('to', e.target.value)}
        >
          <option value="">Quién recibe...</option>
          {membersList
            .filter((m) => (m.user?._id || m._id) !== currentUserId)
            .map((m) => {
              const u = m.user || m;
              return (
                <option key={u._id} value={u._id}>
                  {u.name}
                </option>
              );
            })}
        </select>

        <input
          type="number"
          step="0.01"
          min="0.01"
          placeholder={`Importe (${currency})`}
          className="input input-bordered input-sm w-full"
          value={formState.amount}
          disabled={isLockedFromBalance}
          onChange={(e) => updateField('amount', e.target.value)}
        />

        <select
          aria-label="Método de pago"
          className="select select-bordered select-sm w-full capitalize"
          value={formState.paymentMethod || 'bizum'}
          onChange={(e) => updateField('paymentMethod', e.target.value)}
        >
          {PAYMENT_METHODS.map((method) => (
            <option key={method} value={method} className="capitalize">
              {method}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end gap-2 justify-between">
        <textarea
          rows={2}
          placeholder="Notas (ej. 17/12/26 Taxi 50 EUR, 14/12/26 Cena 10 EUR)"
          className="textarea textarea-bordered textarea-sm grow leading-snug resize-y"
          value={formState.notes || ''}
          onChange={(e) => updateField('notes', e.target.value)}
        />
        <div className="flex gap-2 justify-end shrink-0">
          {isLockedFromBalance && onClear && (
            <button
              type="button"
              onClick={onClear}
              className="btn text-sm btn-ghost btn-sm"
            >
              Limpiar
            </button>
          )}
          <button
            type="button"
            onClick={onCancel}
            className="btn text-sm btn-ghost btn-sm"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn text-sm btn-primary btn-sm"
          >
            {saving ? (
              <span className="loading loading-spinner loading-xs" />
            ) : (
              'Guardar pago'
            )}
          </button>
        </div>
      </div>
    </form>
  );
};