import { useState } from 'react';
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
}) => {
  const [expandedNotes, setExpandedNotes] = useState({});

  const toggleNote = (id) => {
    setExpandedNotes((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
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
                <span className="font-bold text-lg sm:text-base truncate">
                  {otherUser.name}
                </span>
                <span className="badge badge-ghost badge-xs text-sm shrink-0">
                  ({items.length} {items.length === 1 ? 'pago' : 'pagos'})
                </span>
              </div>

              <span className={`font-bold text-lg sm:text-base shrink-0 ${colorClass}`}>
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

                  const rawNote = st.notes || st.note || 'Liquidación registrada';
                  const noteParts = rawNote
                    .split(',')
                    .map((p) => p.trim())
                    .filter(Boolean);
                  const isMultiItem = noteParts.length > 1;
                  const isNoteExpanded = Boolean(expandedNotes[st._id]);

                  return (
                    <div
                      key={st._id}
                      className={`rounded-xl bg-base-100 border transition-all overflow-hidden ${
                        isConfirming ? 'border-warning/60' : 'border-base-200'
                      }`}
                    >
                      <div className="px-3 py-2.5 flex items-start justify-between gap-3 text-sm sm:text-base">
                        <div className="flex items-start gap-2 min-w-0 flex-1">
                          <Handshake className="w-4 h-4 text-success shrink-0 mt-0.5" />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-mono text-base-content/50 shrink-0">
                                {formatShortDate(st.date || st.createdAt)}
                              </span>
                              {st.paymentMethod && (
                                <span className="badge badge-outline badge-xs capitalize shrink-0">
                                  {st.paymentMethod}
                                </span>
                              )}
                            </div>

                            {isMultiItem ? (
                              <div>
                                <button
                                  type="button"
                                  onClick={() => toggleNote(st._id)}
                                  className="text-left inline-flex items-center gap-1.5 font-medium hover:text-primary transition-colors"
                                >
                                  <span>
                                    {noteParts.length} conceptos liquidados
                                  </span>
                                  <ChevronDown
                                    className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                                      isNoteExpanded ? 'rotate-180' : ''
                                    }`}
                                  />
                                </button>

                                {isNoteExpanded && (
                                  <ul className="mt-1.5 space-y-1 pl-3 border-l-2 border-base-300 text-xs sm:text-sm text-base-content/80">
                                    {noteParts.map((part, idx) => (
                                      <li key={idx} className="break-words">
                                        {part}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            ) : (
                              <p className="font-medium break-words whitespace-normal leading-snug">
                                {rawNote}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 pt-0.5">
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
                        <div className="px-3 py-2 bg-warning/10 border-t border-warning/20 flex items-center justify-between gap-2 text-sm text-warning">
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
};