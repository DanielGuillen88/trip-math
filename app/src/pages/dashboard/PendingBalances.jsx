import { Link } from 'react-router-dom';
import { Wallet, ArrowRight } from 'lucide-react';

export const PendingBalances = ({ pendingBalances = [] }) => {
  if (!pendingBalances.length) return null;

  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold flex items-center gap-2">
        <Wallet className="w-5 h-5 text-warning" />
        Saldos pendientes por liquidar ({pendingBalances.length})
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {pendingBalances.map((item) => (
          <Link
            key={`${item.tripId}-${item.toUser._id}`}
            to={`/trips/${item.tripId}`}
            className="card bg-base-100 shadow-sm border border-warning/30 hover:border-warning/70 hover:shadow-md transition-all"
          >
            <div className="card-body p-4 flex-row items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="font-bold truncate">{item.tripTitle}</h3>
                <p className="text-sm text-base-content/70">
                  {item.destination} ·{' '}
                  <span className="font-semibold text-error">
                    -{Number(item.amount).toFixed(2)} {item.currency}
                  </span>{' '}
                  · Debes a <span className="font-medium">{item.toUser.name}</span>
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-base-content/50 shrink-0" />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};