import { useState, useMemo } from 'react';
import { Plus, ArrowUpRight, ArrowDownLeft, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../../services/api.js';
import { groupMySettlements, SettlementForm, SettlementGroupList } from './index.js';
import { ERROR_MESSAGES } from '@trip-math/com';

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

  // Si viene pre-rellenado desde Balances (tiene destinatario e importe y no se ha limpiado)
  const [unlockOverride, setUnlockOverride] = useState(false);
  const isLockedFromBalance = Boolean(
    !unlockOverride && formState.to && formState.amount && formState.notes
  );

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

    const resetForm = () => {
      setUnlockOverride(true);
      setError('');
      setFormState({
        from: currentUserId || '',
        to: '',
        amount: '',
        paymentMethod: 'bizum',
        notes: '',
        expenseIds: [],
      });
    };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const fromId = currentUserId;
    const numericAmount = Number(formState.amount);

    if (!fromId || !formState.to) {
      setError(ERROR_MESSAGES.SETTLEMENTS.MISSING_RECIPIENT);
      return;
    }
    if (fromId === formState.to) {
      setError(ERROR_MESSAGES.SETTLEMENTS.SAME_USER);
      return;
    }
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError(ERROR_MESSAGES.SETTLEMENTS.INVALID_AMOUNT);
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/settlements', {
        method: 'POST',
          body: {
            tripId,
            from: fromId,
            to: formState.to,
            amount: numericAmount,
            paymentMethod: formState.paymentMethod || 'bizum',
            notes: (formState.notes || '').trim(),
            expenseIds: Array.isArray(formState.expenseIds) ? formState.expenseIds : [], // <-- añadir esto
          },
      });
      setShowForm(false);
      resetForm();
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

  const hasAnySettlement = paidGroups.length > 0 || receivedGroups.length > 0;
  const totalPaid = paidGroups.reduce((sum, g) => sum + g.total, 0);
  const totalReceived = receivedGroups.reduce((sum, g) => sum + g.total, 0);

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-bold">Mis liquidaciones</h2>
        <button
          type="button"
          onClick={() => {
            setError('');
            if (!showForm) {
              setUnlockOverride(false);
              setFormState((prev) => ({
                ...prev,
                from: currentUserId || '',
              }));
            }
            setShowForm((prev) => !prev);
          }}
          className="btn text-lg btn-primary btn-sm gap-1.5"
        >
          <Plus className="w-4 h-4" />
          Registrar pago
        </button>
      </div>

      {/* Mostrar el formulario de liquidación al clicar en "Registrar pago" */}
      {showForm && (
        <SettlementForm
          membersList={membersList}
          currency={currency}
          currentUserId={currentUserId}
          isLockedFromBalance={isLockedFromBalance}
          formState={formState}
          setFormState={setFormState}
          error={error}
          saving={saving}
          onSubmit={handleSubmit}
          onClear={resetForm}
          onCancel={() => {
            setShowForm(false);
            resetForm();
          }}
        />
      )}

      {!hasAnySettlement ? (
        <div className="card bg-base-100 shadow-sm p-6 flex-row items-center gap-3 text-base-content/70">
          <CheckCircle2 className="w-5 h-5 text-base-content/40 shrink-0" />
          <p className="text-lg">
            Todavía no tienes pagos registrados ni recibidos en este viaje.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Renderiza la lista de pagos realizados, con acordeones y boton para revocar pagos */}
          {paidGroups.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <h3 className="font-bold text-lg sm:text-base flex items-center gap-2">
                  <ArrowUpRight className="w-4 h-4 text-primary" />
                  Pagos que he realizado
                </h3>
                <span className="text-lg font-bold text-primary">
                  Total: {formatMoney(totalPaid)}
                </span>
              </div>

              <SettlementGroupList
                groups={paidGroups}
                prefix="paid"
                colorClass="text-primary"
                currentUserId={currentUserId}
                isOwner={isOwner}
                formatMoney={formatMoney}
                openAccordions={openAccordions}
                onToggleAccordion={toggleAccordion}
                inlineRevokeId={inlineRevokeId}
                setInlineRevokeId={setInlineRevokeId}
                revoking={revoking}
                onConfirmRevoke={handleConfirmRevoke}
              />
            </div>
          )}

          {/* Renderiza la lista de pagos recibidos, con acordeones y boton para revocar pagos */}
          {receivedGroups.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-1">
                <h3 className="font-bold text-lg sm:text-base flex items-center gap-2">
                  <ArrowDownLeft className="w-4 h-4 text-success" />
                  Pagos que he recibido
                </h3>
                <span className="text-lg font-bold text-success">
                  Total: +{formatMoney(totalReceived)}
                </span>
              </div>

              <SettlementGroupList
                groups={receivedGroups}
                prefix="received"
                colorClass="text-success"
                currentUserId={currentUserId}
                isOwner={isOwner}
                formatMoney={formatMoney}
                openAccordions={openAccordions}
                onToggleAccordion={toggleAccordion}
                inlineRevokeId={inlineRevokeId}
                setInlineRevokeId={setInlineRevokeId}
                revoking={revoking}
                onConfirmRevoke={handleConfirmRevoke}
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
};