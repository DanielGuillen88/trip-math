import { useState, useMemo } from 'react';
import {
  Plus,
  AlertCircle,
  ChevronDown,
  RotateCcw,
  Handshake,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
} from 'lucide-react';
import { PAYMENT_METHODS } from '@trip-math/com';
import { apiRequest } from '../../services/api.js';

const formatShortDate = (isoDate) => {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = String(d.getFullYear()).slice(-2);
  return `${day}/${month}/${year}`;
};

// Agrupa las liquidaciones donde participa el usuario actual por persona
const groupMySettlements = (settlements = [], currentUserId) => {
  const paidByMe = {};
  const receivedByMe = {};

  settlements.forEach((st) => {
    const fromId = st.from?._id || st.from;
    const toId = st.to?._id || st.to;
    const amount = Number(st.amount || 0);

    if (fromId === currentUserId && toId) {
      if (!paidByMe[toId]) {
        paidByMe[toId] = {
          otherUser: { _id: toId, name: st.to?.name || 'Miembro' },
          total: 0,
          items: [],
        };
      }
      paidByMe[toId].total += amount;
      paidByMe[toId].items.push(st);
    } else if (toId === currentUserId && fromId) {
      if (!receivedByMe[fromId]) {
        receivedByMe[fromId] = {
          otherUser: { _id: fromId, name: st.from?.name || 'Miembro' },
          total: 0,
          items: [],
        };
      }
      receivedByMe[fromId].total += amount;
      receivedByMe[fromId].items.push(st);
    }
  });

  const sortGroups = (map) =>
    Object.values(map)
      .map((group) => ({
        ...group,
        total: Number(group.total.toFixed(2)),
        items: [...group.items].sort(
          (a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt)
        ),
      }))
      .sort((a, b) => b.total - a.total);

  return {
    paidGroups: sortGroups(paidByMe),
    receivedGroups: sortGroups(receivedByMe),
  };
};

export const TripSettlementsTab = ({
  tripId,
  settlements,
  membersList,
  currency,
  currentUserId,
  isOwner,
  formatMoney,
  showForm,
  setShowForm,
  formState,
  setFormState,
  onSettlementChanged,
}) => {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [openAccordions, setOpenAccordions] = useState({});
  const [inlineRevokeId, setInlineRevokeId] = useState(null);
  const [revoking, setRevoking] = useState(false);

  const { paidGroups, receivedGroups } = useMemo(
    () => groupMySettlements(settlements, currentUserId),
    [settlements, currentUserId]
  );

  const toggleAccordion = (key) => {
    setOpenAccordions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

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
          tripId,
          from: formState.from,
          to: formState.to,
          amount: numericAmount,
          paymentMethod: formState.paymentMethod || 'bizum',
          notes: (formState.notes || '').trim(),
        },
      });
      setShowForm(false);
      setFormState({
        from: '',
        to: '',
        amount: '',
        paymentMethod: 'bizum',
        notes: '',
      });
      await onSettlementChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmRevoke = async (settlementId) => {
    setRevoking(true);
    try {
      await apiRequest(`/settlements/${settlementId}`, { method: 'DELETE' });
      setInlineRevokeId(null);
      await onSettlementChanged();
    } catch (err) {
      alert(err.message);
    } finally {
      setRevoking(false);
    }
  };

  const renderGroupList = (groups, prefix, colorClass) => (
    <div className="space-y-2.5">
      {groups.map(({ otherUser, total, items }) => {
        const key = `${prefix}-${otherUser._id}`;
        const isOpen = Boolean(openAccordions[key]);

        return (
          <div
            key={key}
            className="rounded-2xl bg-base-100/80 border border-base-300/60 overflow-hidden shadow-xs"
          >
            <button
              type="button"
              onClick={() => toggleAccordion(key)}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 bg-base-100 hover:bg-base-200/50 transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <ChevronDown
                  className={`w-4 h-4 text-base-content/60 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
                <span className="font-bold text-sm sm:text-base truncate">
                  {otherUser.name}
                </span>
                <span className="badge badge-ghost badge-xs font-normal shrink-0">
                  {items.length} {items.length === 1 ? 'pago' : 'pagos'}
                </span>
              </div>

              <span className={`font-bold text-sm sm:text-base shrink-0 ${colorClass}`}>
                {formatMoney(total)}
              </span>
            </button>

            {isOpen && (
              <div className="p-2.5 sm:p-3 space-y-2 border-t border-base-200/80 bg-base-200/30">
                {items.map((st) => {
                  const fromId = st.from?._id || st.from;
                  const toId = st.to?._id || st.to;
                  const canRevoke =
                    isOwner || fromId === currentUserId || toId === currentUserId;
                  const isConfirming = inlineRevokeId === st._id;

                  return (
                    <div
                      key={st._id}
                      className={`rounded-xl bg-base-100 border transition-all overflow-hidden ${
                        isConfirming ? 'border-warning/60' : 'border-base-200'
                      }`}
                    >
                      <div className="px-3 py-2 flex items-center justify-between gap-3 text-xs sm:text-sm">
                        <div className="flex items-center gap-2 min-w-0 flex-wrap">
                          <Handshake className="w-3.5 h-3.5 text-success shrink-0" />
                          <span className="text-xs font-mono text-base-content/50 shrink-0">
                            {formatShortDate(st.date || st.createdAt)}
                          </span>
                          {st.paymentMethod && (
                            <span className="badge badge-outline badge-xs capitalize shrink-0">
                              {st.paymentMethod}
                            </span>
                          )}
                          <span className="font-medium truncate">
                            {st.notes || st.note || 'Liquidación registrada'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`font-semibold ${colorClass}`}>
                            {formatMoney(st.amount)}
                          </span>

                          {canRevoke && !isConfirming && (
                            <button
                              type="button"
                              onClick={() => setInlineRevokeId(st._id)}
                              className="btn btn-ghost btn-xs gap-1 text-base-content/60 hover:text-warning"
                              title="Revocar liquidación"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Revocar</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {isConfirming && (
                        <div className="px-3 py-2 bg-warning/10 border-t border-warning/20 flex items-center justify-between text-xs text-warning">
                          <span className="font-semibold">
                            ¿Revocar este pago? Volverá a aparecer en Balances.
                          </span>
                          <div className="flex gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setInlineRevokeId(null)}
                              disabled={revoking}
                              className="btn btn-ghost btn-xs text-base-content"
                            >
                              No
                            </button>
                            <button
                              type="button"
                              onClick={() => handleConfirmRevoke(st._id)}
                              disabled={revoking}
                              className="btn btn-warning btn-xs"
                            >
                              {revoking ? (
                                <span className="loading loading-spinner loading-xs" />
                              ) : (
                                'Sí, revocar'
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
          </div>
        );
      })}
    </div>
  );

  const hasAnySettlement = paidGroups.length > 0 || receivedGroups.length > 0;
  const totalPaid = paidGroups.reduce((sum, g) => sum + g.total, 0);
  const totalReceived = receivedGroups.reduce((sum, g) => sum + g.total, 0);

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Mis liquidaciones</h2>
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

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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

            <select
              aria-label="Método de pago"
              className="select select-bordered select-sm w-full capitalize"
              value={formState.paymentMethod || 'bizum'}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, paymentMethod: e.target.value }))
              }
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
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, notes: e.target.value }))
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

      {!hasAnySettlement ? (
        <div className="card bg-base-100 shadow-sm p-6 flex-row items-center gap-3 text-base-content/70">
          <CheckCircle2 className="w-5 h-5 text-base-content/40 shrink-0" />
          <p className="text-sm">
            Todavía no tienes pagos registrados ni recibidos en este viaje.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {paidGroups.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <h3 className="font-bold text-sm sm:text-base flex items-center gap-2">
                  <ArrowUpRight className="w-4 h-4 text-primary" />
                  Pagos que he realizado
                </h3>
                <span className="text-sm font-bold text-primary">
                  Total: {formatMoney(totalPaid)}
                </span>
              </div>
              {renderGroupList(paidGroups, 'paid', 'text-primary')}
            </div>
          )}

          {receivedGroups.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <h3 className="font-bold text-sm sm:text-base flex items-center gap-2">
                  <ArrowDownLeft className="w-4 h-4 text-success" />
                  Pagos que he recibido
                </h3>
                <span className="text-sm font-bold text-success">
                  Total: +{formatMoney(totalReceived)}
                </span>
              </div>
              {renderGroupList(receivedGroups, 'received', 'text-success')}
            </div>
          )}
        </div>
      )}
    </section>
  );
};