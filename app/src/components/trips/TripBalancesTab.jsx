import { useState, useMemo } from 'react';
import { ChevronDown, Receipt, Handshake, CheckCircle2, ArrowDownLeft, ArrowUpRight } from 'lucide-react';

const formatShortDate = (isoDate) => {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = String(d.getFullYear()).slice(-2);
  return `${day}/${month}/${year}`;
};

const buildUserMap = (balanceData, expenses, settlements) => {
  const map = {};
  const register = (user) => {
    if (!user) return;
    const id = user._id || user;
    if (id && user.name) {
      map[id] = { _id: id, name: user.name };
    }
  };

  (balanceData?.memberBalances || []).forEach((item) => {
    const u = item.user || item;
    const id = u._id || item.userId;
    if (id) {
      map[id] = { _id: id, name: u.name || item.name || 'Miembro' };
    }
  });

  (expenses || []).forEach((exp) => {
    register(exp.paidBy);
    (exp.splits || []).forEach((s) => register(s.user));
  });

  (settlements || []).forEach((st) => {
    register(st.from);
    register(st.to);
  });

  return map;
};

// Calcula solo las relaciones donde participa el usuario actual (privacidad)
// y deja en `items` únicamente los gastos pendientes de saldar
const calculateMyBalances = (expenses = [], settlements = [], userMap = {}, currentUserId) => {
  const counterparts = {};

  const getEntry = (otherUserId) => {
    if (!counterparts[otherUserId]) {
      counterparts[otherUserId] = {
        otherUser: userMap[otherUserId] || { _id: otherUserId, name: 'Miembro' },
        // net > 0 => YO le debo a otherUser; net < 0 => otherUser ME debe a mí
        net: 0,
        items: [],
        settlementNotes: [],
      };
    }
    return counterparts[otherUserId];
  };

  // 1. Gastos compartidos donde yo soy deudor o pagador
  expenses.forEach((exp) => {
    if (exp.expenseType !== 'shared') return;
    const payerId = exp.paidBy?._id || exp.paidBy;
    if (!payerId) return;

    (exp.splits || []).forEach((split) => {
      const debtorId = split.user?._id || split.user;
      const amount = Number(split.amount || 0);
      if (!debtorId || debtorId === payerId || amount <= 0) return;

      if (debtorId === currentUserId) {
        const entry = getEntry(payerId);
        entry.net += amount;
        entry.items.push({
          id: `exp-${exp._id}-${debtorId}`,
          expenseId: exp._id,
          type: 'expense',
          direction: 'i_owe',
          title: exp.title,
          date: exp.date || exp.createdAt,
          amount,
        });
      } else if (payerId === currentUserId) {
        const entry = getEntry(debtorId);
        entry.net -= amount;
        entry.items.push({
          id: `exp-${exp._id}-${debtorId}`,
          expenseId: exp._id,
          type: 'expense',
          direction: 'owes_me',
          title: exp.title,
          date: exp.date || exp.createdAt,
          amount,
        });
      }
    });
  });

  // 2. Descontar liquidaciones (no se añaden al listado visual de Balances)
  settlements.forEach((st) => {
    const fromId = st.from?._id || st.from;
    const toId = st.to?._id || st.to;
    const amount = Number(st.amount || 0);
    if (!fromId || !toId || fromId === toId || amount <= 0) return;

    const noteText = (st.notes || st.note || '').toLowerCase();

    if (fromId === currentUserId) {
      const entry = getEntry(toId);
      entry.net -= amount;
      if (noteText) entry.settlementNotes.push(noteText);
    } else if (toId === currentUserId) {
      const entry = getEntry(fromId);
      entry.net += amount;
      if (noteText) entry.settlementNotes.push(noteText);
    }
  });

  const iOweList = [];
  const owesMeList = [];

  Object.values(counterparts).forEach((entry) => {
    const roundedNet = Number(entry.net.toFixed(2));
    if (Math.abs(roundedNet) <= 0.01) return;

    // Filtrar gastos que ya aparecen mencionados en las notas de alguna liquidación
    const allNotes = entry.settlementNotes.join(' | ');
    const pendingItems = entry.items.filter((item) => {
      if (!allNotes) return true;
      const dateStr = formatShortDate(item.date).toLowerCase();
      const titleStr = (item.title || '').toLowerCase().trim();
      if (!titleStr) return true;
      const signature = `${dateStr} ${titleStr}`;
      return !allNotes.includes(signature) && !allNotes.includes(titleStr);
    });

    const sortedItems = [...pendingItems].sort(
      (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
    );

    if (roundedNet > 0.01) {
      iOweList.push({
        otherUser: entry.otherUser,
        total: roundedNet,
        items: sortedItems,
      });
    } else {
      owesMeList.push({
        otherUser: entry.otherUser,
        total: Math.abs(roundedNet),
        items: sortedItems,
      });
    }
  });

  iOweList.sort((a, b) => b.total - a.total);
  owesMeList.sort((a, b) => b.total - a.total);

  return { iOweList, owesMeList };
};

export const TripBalancesTab = ({
  balanceData,
  expenses = [],
  settlements = [],
  currentUserId,
  formatMoney,
  onQuickSettle,
}) => {
  const [openAccordions, setOpenAccordions] = useState({});

  const userMap = useMemo(
    () => buildUserMap(balanceData, expenses, settlements),
    [balanceData, expenses, settlements]
  );

  const { iOweList, owesMeList } = useMemo(
    () => calculateMyBalances(expenses, settlements, userMap, currentUserId),
    [expenses, settlements, userMap, currentUserId]
  );

  const toggleAccordion = (key) => {
    setOpenAccordions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const totalIOwe = iOweList.reduce((sum, item) => sum + item.total, 0);
  const totalOwesMe = owesMeList.reduce((sum, item) => sum + item.total, 0);

  // Construye la nota detallada: "17/12/26 Taxi 50 EUR, 14/12/26 Cena 10 EUR"
  const buildSettlementNotes = (entries) =>
    entries
      .filter((item) => item.type === 'expense')
      .map((item) => {
        const signedAmount =
          item.direction === 'i_owe'
            ? formatMoney(item.amount)
            : `-${formatMoney(item.amount)}`;
        return `${formatShortDate(item.date)} ${item.title} ${signedAmount}`;
      })
      .join(', ');

  return (
    <section className="space-y-6">
      {/* BLOQUE PRINCIPAL: LO QUE YO DEBO */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <h2 className="font-bold text-base sm:text-lg flex items-center gap-2">
            <ArrowUpRight className="w-5 h-5 text-error" />
            Lo que debo
          </h2>
          {totalIOwe > 0 && (
            <span className="text-sm font-bold text-error">
              Total: {formatMoney(totalIOwe)}
            </span>
          )}
        </div>

        {iOweList.length === 0 ? (
          <div className="card bg-base-100 shadow-sm border border-success/20 p-5 flex-row items-center gap-3 text-success">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <p className="text-sm font-medium">
              ¡Estás al día! No le debes dinero a nadie en este viaje.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {iOweList.map(({ otherUser, total, items }) => {
              const key = `owe-${otherUser._id}`;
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
                      onClick={() => toggleAccordion(key)}
                      className="flex items-center gap-2 text-left grow min-w-0"
                    >
                      <ChevronDown
                        className={`w-4 h-4 text-base-content/60 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                      <span className="font-bold text-sm sm:text-base truncate">
                        {otherUser.name}
                      </span>
                      <span className="badge badge-ghost badge-xs font-normal shrink-0">
                        {items.length} {items.length === 1 ? 'movimiento' : 'movimientos'}
                      </span>
                    </button>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-bold text-sm sm:text-base text-error">
                        {formatMoney(total)}
                      </span>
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
                    </div>
                  </div>

                  {/* Desglose por gasto al abrir */}
                  {isOpen && (
                    <div className="p-2.5 sm:p-3 space-y-2 border-t border-base-200/80 bg-base-200/30">
                      {items.map((item) => {
                        const isExpenseIOwe = item.type === 'expense' && item.direction === 'i_owe';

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
                              <span
                                className={`font-semibold ${
                                  isExpenseIOwe ? 'text-error' : 'text-success'
                                }`}
                              >
                                {isExpenseIOwe
                                  ? formatMoney(item.amount)
                                  : `-${formatMoney(item.amount)}`}
                              </span>

                              {isExpenseIOwe && (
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
        )}
      </div>

      {/* BLOQUE SECUNDARIO: LO QUE ME DEBEN A MÍ */}
      {owesMeList.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-base-300/60">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="font-bold text-base flex items-center gap-2 text-base-content/80">
              <ArrowDownLeft className="w-5 h-5 text-success" />
              Me deben
            </h2>
            <span className="text-sm font-bold text-success">
              Total: +{formatMoney(totalOwesMe)}
            </span>
          </div>

          <div className="space-y-2.5">
            {owesMeList.map(({ otherUser, total, items }) => {
              const key = `owed-${otherUser._id}`;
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
                      <span className="font-bold text-sm truncate">{otherUser.name}</span>
                      <span className="badge badge-ghost badge-xs font-normal shrink-0">
                        {items.length} {items.length === 1 ? 'movimiento' : 'movimientos'}
                      </span>
                    </div>
                    <span className="font-bold text-sm text-success shrink-0">
                      +{formatMoney(total)}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="p-2.5 sm:p-3 space-y-2 border-t border-base-200/80 bg-base-200/30">
                      {items.map((item) => (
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
                          <span
                            className={`font-semibold shrink-0 ${
                              item.direction === 'owes_me' ? 'text-success' : 'text-base-content/60'
                            }`}
                          >
                            {(() => {
                              const isPositiveForMe =
                                item.direction === 'owes_me' || item.direction === 'i_paid';

                              const colorClass =
                                item.direction === 'owes_me'
                                  ? 'text-success'
                                  : item.direction === 'i_paid'
                                  ? 'text-success'
                                  : item.direction === 'i_owe'
                                  ? 'text-error'
                                  : 'text-base-content/60';

                              return (
                                <span className={`font-semibold shrink-0 ${colorClass}`}>
                                  {isPositiveForMe
                                    ? `+${formatMoney(item.amount)}`
                                    : `-${formatMoney(item.amount)}`}
                                </span>
                              );
                            })()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};