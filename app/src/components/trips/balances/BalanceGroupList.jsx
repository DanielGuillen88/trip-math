import { ChevronDown, Receipt, Handshake } from 'lucide-react';
import { formatShortDate, buildSettlementNotes } from './balanceUtils.js';

// Lista de deudas agrupadas por usuario
export const BalanceGroupList = ({
  groups,
  variant = 'owe', // 'owe' | 'owed'
  currentUserId,
  formatMoney,
  openAccordions,
  onToggleAccordion,
  onQuickSettle,
}) => {
  const isOweSection = variant === 'owe';

  return (
    <div className={isOweSection ? 'space-y-3' : 'space-y-2.5'}>
      {groups.map(({ otherUser, total, items }) => {
        const key = `${variant}-${otherUser._id}`;
        const isOpen = Boolean(openAccordions[key]);

        return (
          <div
            key={key}
            className="rounded-2xl bg-base-100/80 border border-base-300/60 overflow-hidden shadow-xs"
          >
            {/* Cabecera del acordeón */}
            <div className="px-4 py-3 flex items-center justify-between gap-3 bg-base-100">
              <button
                type="button"
                onClick={() => onToggleAccordion(key)}
                className="flex items-center gap-2 text-left grow min-w-0"
              >
                <ChevronDown
                  className={`w-4 h-4 text-base-content/60 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
                <span
                  className={`font-bold truncate ${
                    isOweSection ? 'text-lg sm:text-base' : 'text-lg'
                  }`}
                >
                  {otherUser.name}
                </span>
                <span className="badge badge-ghost badge-xs text-sm shrink-0">
                  ({items.length} {items.length === 1 ? 'pendiente' : 'pendientes'})
                </span>
              </button>

              <div className="flex items-center gap-2.5 shrink-0">

                {isOweSection && (
                  <button
                    type="button"
                    onClick={() =>
                      onQuickSettle({
                        from: { _id: currentUserId },
                        to: otherUser,
                        amount: total,
                        notes: buildSettlementNotes(items, formatMoney),
                        expenseIds: items
                          .filter((i) => i.type === 'expense' && i.expenseId)
                          .map((i) => i.expenseId),
                      })
                    }
                    className="btn btn-outline text-sm btn-primary btn-xs"
                  >
                    Pagar todo
                  </button>
                )}

                <span
                  className={`font-bold text-xl ${
                    isOweSection
                      ? 'text-sm sm:text-base text-error'
                      : 'text-sm text-success'
                  }`}
                >
                  {isOweSection ? formatMoney(total) : `${formatMoney(total)}`}
                </span>
              </div>
            </div>

            {/* Desglose por movimiento */}
            {isOpen && (
              <div className="p-2.5 sm:p-3 space-y-2 border-t border-base-200/80 bg-base-200/30">
                {items.map((item) => {
                  const isPayableIOwe =
                    (item.type === 'expense' || item.type === 'adjustment') && item.direction === 'i_owe';

                  const amountLabel = isOweSection
                    ? isPayableIOwe
                      ? formatMoney(item.amount)
                      : `-${formatMoney(item.amount)}`
                    : item.direction === 'owes_me' || item.direction === 'i_paid'
                    ? `${formatMoney(item.amount)}`
                    : `-${formatMoney(item.amount)}`;

                  const amountColor = isOweSection
                    ? isPayableIOwe
                      ? 'text-error'
                      : 'text-success'
                    : item.direction === 'owes_me' || item.direction === 'i_paid'
                    ? 'text-success'
                    : item.direction === 'i_owe'
                    ? 'text-error'
                    : 'text-base-content/60';

                  return (
                    <div
                      key={item.id}
                      className="px-3 py-2 rounded-xl bg-base-100 border border-base-200 flex items-center justify-between gap-3 text-sm sm:text-lg"
                    >
                        <div className="flex items-center gap-2 min-w-0">
                            {item.type === 'settlement' || item.type === 'adjustment' ? (
                              <Handshake className="w-3.5 h-3.5 text-warning shrink-0" />
                            ) : (
                              <Receipt className="w-3.5 h-3.5 text-primary shrink-0" />
                            )}
                            <span className="text-sm font-mono text-base-content/50 shrink-0">
                            {formatShortDate(item.date)}
                            </span>
                            <span className="font-medium truncate">{item.title}</span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">

                            {isOweSection && isPayableIOwe && (
                            <button
                                type="button"
                                onClick={() =>
                                  onQuickSettle({
                                    from: { _id: currentUserId },
                                    to: otherUser,
                                    amount: item.amount,
                                    notes: buildSettlementNotes([item], formatMoney),
                                    expenseIds: item.expenseId ? [item.expenseId] : [],
                                  })
                                }
                                className="btn btn-outline text-sm btn-primary btn-xs"
                            >
                                Pagar
                            </button>
                            )}

                            <span className={`font-semibold text-lg shrink-0 ${amountColor}`}>
                            {amountLabel}
                            </span>

                        </div>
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