import { ChevronDown, RotateCcw, Handshake } from 'lucide-react';
import { formatShortDate } from './settlementUtils.js';

// Renderiza una lista de grupos de liquidaciones (pagadas o recibidas) con acordeones y boton para revocar pagos
export const SettlementGroupList = ({
  groups,
  prefix,
  colorClass,
  currentUserId,
  isOwner,
  formatMoney,
  openAccordions,
  onToggleAccordion,
  inlineRevokeId,
  setInlineRevokeId,
  revoking,
  onConfirmRevoke,
}) => (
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
            onClick={() => onToggleAccordion(key)}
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
                            onClick={() => onConfirmRevoke(st._id)}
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