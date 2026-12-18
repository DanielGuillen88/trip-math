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
                    isOweSection ? 'text-sm sm:text-base' : 'text-sm'
                  }`}
                >
                  {otherUser.name}
                </span>
                <span className="badge badge-ghost badge-xs font-normal shrink-0">
                  {items.length} {items.length === 1 ? 'movimiento' : 'movimientos'}
                </span>
              </button>

              <div className="flex items-center gap-2.5 shrink-0">
                <span
                  className={`font-bold ${
                    isOweSection
                      ? 'text-sm sm:text-base text-error'
                      : 'text-sm text-success'
                  }`}
                >
                  {isOweSection ? formatMoney(total) : `+${formatMoney(total)}`}
                </span>

                {isOweSection && (
                  <button
                    type="button"
                    onClick={() =>
                      onQuickSettle({
                        from: { _id: currentUserId },
                        to: otherUser,
                        amount: total,
                        notes: buildSettlementNotes(items, formatMoney),
                      })
                    }
                    className="btn btn-primary btn-xs"
                  >
                    Saldar todo
                  </button>
                )}
              </div>
            </div>

            {/* Desglose por movimiento */}
            {isOpen && (
              <div className="p-2.5 sm:p-3 space-y-2 border-t border-base-200/80 bg-base-200/30">
                {items.map((item) => {
                  const isExpenseIOwe =
                    item.type === 'expense' && item.direction === 'i_owe';

                  const amountLabel = isOweSection
                    ? isExpenseIOwe
                      ? formatMoney(item.amount)
                      : `-${formatMoney(item.amount)}`
                    : item.direction === 'owes_me' || item.direction === 'i_paid'
                    ? `+${formatMoney(item.amount)}`
                    : `-${formatMoney(item.amount)}`;

                  const amountColor = isOweSection
                    ? isExpenseIOwe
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
                      className="px-3 py-2 rounded-xl bg-base-100 border border-base-200 flex items-center justify-between gap-3 text-xs sm:text-sm"
                    >
                        <div className="flex items-center gap-2 min-w-0">
                            {item.type === 'settlement' ? (
                            <Handshake className="w-3.5 h-3.5 text-success shrink-0" />
                            ) : (
                            <Receipt className="w-3.5 h-3.5 text-primary shrink-0" />
                            )}
                            <span className="text-xs font-mono text-base-content/50 shrink-0">
                            {formatShortDate(item.date)}
                            </span>
                            <span className="font-medium truncate">{item.title}</span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <span className={`font-semibold shrink-0 ${amountColor}`}>
                            {amountLabel}
                            </span>

                            {isOweSection && isExpenseIOwe && (
                            <button
                                type="button"
                                onClick={() =>
                                onQuickSettle({
                                    from: { _id: currentUserId },
                                    to: otherUser,
                                    amount: item.amount,
                                    notes: buildSettlementNotes([item], formatMoney),
                                })
                                }
                                className="btn btn-outline btn-primary btn-xs"
                            >
                                Saldar
                            </button>
                            )}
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