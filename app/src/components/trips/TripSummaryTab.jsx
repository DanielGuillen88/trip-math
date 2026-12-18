import { useState, useMemo } from 'react';

// Calcula la parte exacta que le corresponde al usuario actual en un gasto
const getMyShareAmount = (expense, currentUserId) => {
  if (expense.expenseType === 'personal') {
    const paidById = expense.paidBy?._id || expense.paidBy;
    return paidById === currentUserId ? Number(expense.amount || 0) : 0;
  }

  const mySplit = (expense.splits || []).find(
    (s) => (s.user?._id || s.user) === currentUserId
  );
  return Number(mySplit?.amount || 0);
};

export const TripSummaryTab = ({
  expenses = [],
  currentUserId,
  formatMoney,
}) => {
  const [filter, setFilter] = useState('all'); // 'all' | 'shared' | 'personal'

  const { categoryBreakdown, totalAmount } = useMemo(() => {
    const filtered = expenses.filter((exp) => {
      if (filter === 'shared' && exp.expenseType !== 'shared') return false;
      if (filter === 'personal' && exp.expenseType !== 'personal') return false;
      return true;
    });

    const totalsMap = filtered.reduce((acc, exp) => {
      const cat = exp.category || 'Otros';
      const myShare = getMyShareAmount(exp, currentUserId);
      if (myShare > 0) {
        acc[cat] = (acc[cat] || 0) + myShare;
      }
      return acc;
    }, {});

    const breakdown = Object.entries(totalsMap)
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total);

    const sum = breakdown.reduce((acc, item) => acc + item.total, 0);

    return { categoryBreakdown: breakdown, totalAmount: sum };
  }, [expenses, currentUserId, filter]);

  return (
    <section className="space-y-4">
      {/* Filtro rápido para el resumen */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="join">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`btn btn-xs text-lg sm:btn-sm join-item ${
              filter === 'all' ? 'btn-primary' : 'bg-base-100'
            }`}
          >
            Todos
          </button>
          <button
            type="button"
            onClick={() => setFilter('shared')}
            className={`btn btn-xs text-lg sm:btn-sm join-item ${
              filter === 'shared' ? 'btn-primary' : 'bg-base-100'
            }`}
          >
            Compartidos
          </button>
          <button
            type="button"
            onClick={() => setFilter('personal')}
            className={`btn btn-xs text-lg sm:btn-sm join-item ${
              filter === 'personal' ? 'btn-primary' : 'bg-base-100'
            }`}
          >
            Personales
          </button>
        </div>

        <span className="text-lg text-base-content/70">
          Total ({filter === 'shared' ? 'Compartidos' : filter === 'personal' ? 'Personales' : 'Todos'}):{' '}
          <strong className="text-primary">{formatMoney(totalAmount)}</strong>
        </span>
      </div>

      {/* Desglose visual por categorías (sobre mi gasto real) */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold uppercase tracking-wider text-base-content/60">
              Mi desglose por categoría (
              {filter === 'shared'
                ? 'Compartidos'
                : filter === 'personal'
                ? 'Personales'
                : 'Todos'}
              )
            </h3>
            <span className="text-lg text-base-content/50">
              {categoryBreakdown.length}{' '}
              {categoryBreakdown.length === 1 ? 'categoría' : 'categorías'}
            </span>
          </div>

          {categoryBreakdown.length === 0 ? (
            <p className="text-lg text-base-content/60 py-3">
              Añade algún gasto para ver tu reparto por categorías.
            </p>
          ) : (
            <div className="space-y-2.5">
              {categoryBreakdown.map(({ category, total }) => {
                const pct =
                  totalAmount > 0 ? Math.round((total / totalAmount) * 100) : 0;

                return (
                  <div key={category} className="space-y-1">
                    <div className="flex items-center justify-between text-sm sm:text-lg">
                      <span className="font-medium">{category}</span>
                      <span className="text-base-content/80">
                        <strong>{formatMoney(total)}</strong>{' '}
                        <span className="text-base-content/50">({pct}%)</span>
                      </span>
                    </div>
                    <progress
                      className="progress progress-primary w-full h-2.5"
                      value={total}
                      max={totalAmount || 1}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};