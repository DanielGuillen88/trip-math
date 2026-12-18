import { AlertCircle } from 'lucide-react';
import { PAYMENT_METHODS } from '@trip-math/com';

// Formulario para crear un nuevo pago entre miembros, validaciones y estados de error
export const SettlementForm = ({
  membersList,
  currency,
  formState,
  setFormState,
  error,
  saving,
  onSubmit,
  onCancel,
}) => {
  const updateField = (field, value) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <form
      onSubmit={onSubmit}
      className="card bg-base-100 shadow-sm border border-primary/30 p-4 space-y-3"
    >
      <h3 className="font-bold text-lg">Nuevo pago entre miembros</h3>

      {error && (
        <div className="alert alert-error text-sm py-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select
          className="select select-bordered select-sm w-full"
          value={formState.from}
          onChange={(e) => updateField('from', e.target.value)}
        >
          <option value="">Quién paga...</option>
          {membersList.map((m) => {
            const u = m.user || m;
            return (
              <option key={u._id} value={u._id}>
                {u.name}
              </option>
            );
          })}
        </select>

        <select
          className="select select-bordered select-sm w-full"
          value={formState.to}
          onChange={(e) => updateField('to', e.target.value)}
        >
          <option value="">Quién recibe...</option>
          {membersList.map((m) => {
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

      <div className="flex flex-col sm:flex-row gap-2 justify-between">
        <input
          type="text"
          placeholder="Notas (ej. 17/12/26 Taxi 50 EUR, 14/12/26 Cena 10 EUR)"
          className="input input-bordered input-sm grow"
          value={formState.notes || ''}
          onChange={(e) => updateField('notes', e.target.value)}
        />
        <div className="flex gap-2 justify-end">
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