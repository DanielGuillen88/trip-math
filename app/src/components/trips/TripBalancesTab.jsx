import { ArrowRight } from 'lucide-react';

export const TripBalancesTab = ({ balanceData, formatMoney, onQuickSettle }) => {
  return (
    <section className="grid gap-6 md:grid-cols-2">
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body p-5 space-y-3">
          <h2 className="font-bold text-lg">Saldo por miembro</h2>
          {!balanceData?.memberBalances?.length ? (
            <p className="text-sm text-base-content/70">Sin datos de balance aún.</p>
          ) : (
            <div className="divide-y divide-base-200">
              {balanceData.memberBalances.map((item) => {
                const net = Number(item.netBalance ?? item.balance ?? 0);
                const memberName = item.user?.name || item.name || 'Miembro';
                const memberId = item.user?._id || item.userId || memberName;

                return (
                  <div key={memberId} className="py-3 flex items-center justify-between">
                    <span className="font-medium">{memberName}</span>
                    <span
                      className={`font-bold ${
                        net > 0.01
                          ? 'text-success'
                          : net < -0.01
                          ? 'text-error'
                          : 'text-base-content/60'
                      }`}
                    >
                      {net > 0.01 ? `+${formatMoney(net)}` : formatMoney(net)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="card bg-base-100 shadow-sm">
        <div className="card-body p-5 space-y-3">
          <h2 className="font-bold text-lg">Cómo saldar cuentas</h2>
          {!balanceData?.suggestedSettlements?.length ? (
            <div className="p-4 rounded-xl bg-success/10 text-success text-sm font-medium">
              ¡Todas las cuentas están al día! Nadie debe nada.
            </div>
          ) : (
            <div className="space-y-2.5">
              {balanceData.suggestedSettlements.map((debt, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-base-200/70 flex items-center justify-between gap-3"
                >
                  <div className="text-sm flex items-center gap-1.5 flex-wrap">
                    <strong className="text-error">{debt.from?.name || 'Deudor'}</strong>
                    <ArrowRight className="w-3.5 h-3.5 text-base-content/50" />
                    <strong className="text-success">{debt.to?.name || 'Acreedor'}</strong>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold text-sm">{formatMoney(debt.amount)}</span>
                    <button
                      type="button"
                      onClick={() => onQuickSettle(debt)}
                      className="btn btn-primary btn-xs"
                    >
                      Saldar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};