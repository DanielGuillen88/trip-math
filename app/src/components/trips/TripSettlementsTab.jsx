import { useState } from 'react';
import { Plus, AlertCircle, ArrowRight, Trash2 } from 'lucide-react';
import { apiRequest } from '../../services/api.js';

export const TripSettlementsTab = ({
  tripId,
  settlements,
  membersList,
  currency,
  currentUserId,
  isOwner,
  formatMoney,
  formatDate,
  showForm,
  setShowForm,
  formState,
  setFormState,
  onSettlementChanged,
}) => {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [inlineDeleteId, setInlineDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const numericAmount = Number(formState.amount);
    if (!formState.from || !formState.to) {
      setError('Selecciona quién paga y quién recibe.');
      return;
    }
    if (formState.from === formState.to) {
      setError('El pagador y el receptor no pueden ser la misma persona.');
      return;
    }
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError('El importe debe ser mayor que 0.');
      return;
    }

    setSaving(true);
    try {
      await apiRequest('/settlements', {
        method: 'POST',
        body: {
          trip: tripId,
          from: formState.from,
          to: formState.to,
          amount: numericAmount,
          note: formState.note.trim(),
        },
      });
      setShowForm(false);
      setFormState({ from: '', to: '', amount: '', note: '' });
      await onSettlementChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async (settlementId) => {
    setDeleting(true);
    try {
      await apiRequest(`/settlements/${settlementId}`, { method: 'DELETE' });
      setInlineDeleteId(null);
      await onSettlementChanged();
    } catch (err) {
      alert(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Historial de liquidaciones</h2>
        <button
          type="button"
          onClick={() => {
            setError('');
            setShowForm((prev) => !prev);
          }}
          className="btn btn-primary btn-sm gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Registrar pago
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="card bg-base-100 shadow-sm border border-primary/30 p-4 space-y-3"
        >
          <h3 className="font-bold text-sm">Nuevo pago entre miembros</h3>

          {error && (
            <div className="alert alert-error text-xs py-2">
              <AlertCircle className="w-4 h-4" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <select
              className="select select-bordered select-sm w-full"
              value={formState.from}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, from: e.target.value }))
              }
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
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, to: e.target.value }))
              }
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
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, amount: e.target.value }))
              }
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2 justify-between">
            <input
              type="text"
              placeholder="Nota opcional (ej. Bizum cena)"
              className="input input-bordered input-sm grow"
              value={formState.note}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, note: e.target.value }))
              }
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="btn btn-ghost btn-sm"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn btn-primary btn-sm"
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
      )}

      {settlements.length === 0 ? (
        <div className="card bg-base-100 shadow-sm p-8 text-center text-base-content/70">
          No se ha registrado ninguna liquidación en este viaje.
        </div>
      ) : (
        <div className="space-y-2.5">
          {settlements.map((settlement) => {
            const fromId = settlement.from?._id || settlement.from;
            const toId = settlement.to?._id || settlement.to;
            const canDelete =
              isOwner || fromId === currentUserId || toId === currentUserId;
            const isConfirming = inlineDeleteId === settlement._id;

            return (
              <div
                key={settlement._id}
                className={`card bg-base-100 shadow-sm border transition-all ${
                  isConfirming ? 'border-error/60' : 'border-transparent'
                }`}
              >
                <div className="card-body p-4 flex-row items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-sm flex-wrap">
                      <strong>{settlement.from?.name || 'Miembro'}</strong>
                      <ArrowRight className="w-3.5 h-3.5 text-primary" />
                      <strong>{settlement.to?.name || 'Miembro'}</strong>
                    </div>
                    <p className="text-xs text-base-content/70">
                      {formatDate(settlement.date || settlement.createdAt)}
                      {settlement.note ? ` · ${settlement.note}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-bold text-success">
                      {formatMoney(settlement.amount)}
                    </span>

                    {canDelete && !isConfirming && (
                      <button
                        type="button"
                        onClick={() => setInlineDeleteId(settlement._id)}
                        className="btn btn-ghost btn-xs btn-square text-base-content/60 hover:text-error"
                        title="Eliminar liquidación"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {isConfirming && (
                  <div className="px-4 py-2.5 bg-error/10 border-t border-error/20 flex items-center justify-between text-xs text-error">
                    <span className="font-semibold">
                      ¿Eliminar esta liquidación?
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setInlineDeleteId(null)}
                        disabled={deleting}
                        className="btn btn-ghost btn-xs text-base-content"
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(settlement._id)}
                        disabled={deleting}
                        className="btn btn-error btn-xs"
                      >
                        {deleting ? (
                          <span className="loading loading-spinner loading-xs" />
                        ) : (
                          'Sí, eliminar'
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};