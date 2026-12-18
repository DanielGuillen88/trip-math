import { useState, useMemo } from 'react';
import { CheckCircle2, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { buildUserMap, calculateMyBalances, BalanceGroupList } from './index.js';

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
          
          <BalanceGroupList
            groups={iOweList}
            variant="owe"
            currentUserId={currentUserId}
            formatMoney={formatMoney}
            openAccordions={openAccordions}
            onToggleAccordion={toggleAccordion}
            onQuickSettle={onQuickSettle}
          />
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

          <BalanceGroupList
            groups={owesMeList}
            variant="owed"
            currentUserId={currentUserId}
            formatMoney={formatMoney}
            openAccordions={openAccordions}
            onToggleAccordion={toggleAccordion}
            onQuickSettle={onQuickSettle}
          />
        </div>
      )}
    </section>
  );
};