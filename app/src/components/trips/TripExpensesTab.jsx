import { useState } from 'react';
import { Lock, Globe, Pencil, Trash2, Search, X } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '@trip-math/com';

const normalizeText = (text = '') =>
  text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export const TripExpensesTab = ({
  expenses,
  currentUserId,
  isOwner,
  formatMoney,
  formatDate,
  onEditExpense,
  onDeleteExpense,
}) => {
  const [expenseFilter, setExpenseFilter] = useState('all'); // 'all' | 'shared' | 'personal'
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [inlineEditId, setInlineEditId] = useState(null);
  const [inlineDeleteId, setInlineDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filteredExpenses = expenses.filter((exp) => {
    if (expenseFilter === 'shared' && exp.expenseType !== 'shared') return false;
    if (expenseFilter === 'personal' && exp.expenseType !== 'personal') return false;
    if (categoryFilter !== 'all' && (exp.category || 'Otros') !== categoryFilter) {
      return false;
    }

    const query = normalizeText(searchQuery.trim());
    if (!query) return true;

    return (
      normalizeText(exp.title).includes(query) ||
      normalizeText(exp.notes).includes(query) ||
      normalizeText(exp.paidBy?.name).includes(query)
    );
  });

  const hasActiveSearchOrCategory =
    searchQuery.trim() !== '' || categoryFilter !== 'all';

  const categoryTotalsMap = filteredExpenses.reduce((acc, exp) => {
    const cat = exp.category || 'Otros';
    acc[cat] = (acc[cat] || 0) + Number(exp.amount || 0);
    return acc;
  }, {});

  const categoryBreakdown = Object.entries(categoryTotalsMap)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);

  const filteredTotalAmount = categoryBreakdown.reduce(
    (acc, item) => acc + item.total,
    0
  );

  const handleConfirmDelete = async (expenseId) => {
    setDeleting(true);
    try {
      await onDeleteExpense(expenseId);
      setInlineDeleteId(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="space-y-4">
      {/* Barra de filtros por tipo, categoría y buscador */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="join shrink-0">
          <button
            type="button"
            onClick={() => setExpenseFilter('all')}
            className={`btn btn-xs sm:btn-sm join-item ${
              expenseFilter === 'all' ? 'btn-primary' : 'bg-base-100'
            }`}
          >
            Todos ({expenses.length})
          </button>
          <button
            type="button"
            onClick={() => setExpenseFilter('shared')}
            className={`btn btn-xs sm:btn-sm join-item ${
              expenseFilter === 'shared' ? 'btn-primary' : 'bg-base-100'
            }`}
          >
            Compartidos
          </button>
          <button
            type="button"
            onClick={() => setExpenseFilter('personal')}
            className={`btn btn-xs sm:btn-sm join-item ${
              expenseFilter === 'personal' ? 'btn-primary' : 'bg-base-100'
            }`}
          >
            Personales
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 grow md:justify-end">
          <label className="input input-bordered input-xs sm:input-sm bg-base-100 flex items-center gap-2 w-full sm:max-w-xs">
            <Search className="w-3.5 h-3.5 text-base-content/50 shrink-0" />
            <input
              type="text"
              placeholder="Buscar concepto, nota o pagador..."
              className="grow"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="btn btn-ghost btn-xs btn-circle h-5 w-5 min-h-0"
                aria-label="Limpiar búsqueda"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </label>

          <select
            aria-label="Filtrar por categoría"
            className="select select-bordered select-xs sm:select-sm bg-base-100 w-full sm:w-44"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">Todas las categorías</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Desglose visual por categorías */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
              Desglose por categoría (
              {expenseFilter === 'shared'
                ? 'Compartidos'
                : expenseFilter === 'personal'
                ? 'Personales'
                : 'Todos'}
              )
            </h3>
          </div>

          {categoryBreakdown.length === 0 ? (
            <p className="text-xs text-base-content/60 py-3">
              Añade algún gasto para ver el reparto por categorías.
            </p>
          ) : (
            <div className="space-y-2">
              {categoryBreakdown.map(({ category, total }) => {
                const pct =
                  filteredTotalAmount > 0
                    ? Math.round((total / filteredTotalAmount) * 100)
                    : 0;

                return (
                  <div key={category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">{category}</span>
                      <span className="text-base-content/80">
                        <strong>{formatMoney(total)}</strong>{' '}
                        <span className="text-base-content/50">({pct}%)</span>
                      </span>
                    </div>
                    <progress
                      className="progress progress-primary w-full h-2"
                      value={total}
                      max={filteredTotalAmount || 1}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Listado de gastos */}
      {filteredExpenses.length === 0 ? (
        <div className="card bg-base-100 shadow-sm p-8 text-center space-y-3">
          <p className="text-base-content/70">
            {hasActiveSearchOrCategory
              ? 'No hay gastos que coincidan con tu búsqueda o categoría seleccionada.'
              : 'No hay gastos registrados en esta categoría todavía.'}
          </p>
          {hasActiveSearchOrCategory && (
            <div>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('all');
                }}
                className="btn btn-ghost btn-xs text-primary"
              >
                Limpiar filtros de búsqueda
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredExpenses.map((expense) => {
            const paidById = expense.paidBy?._id || expense.paidBy;
            const canModify = paidById === currentUserId || isOwner;
            const isConfirmingDelete = inlineDeleteId === expense._id;
            const isConfirmingEdit = inlineEditId === expense._id;

            return (
              <div
                key={expense._id}
                className={`card bg-base-100 shadow-sm border transition-all ${
                  isConfirmingDelete
                    ? 'border-error/60'
                    : isConfirmingEdit
                    ? 'border-warning/60'
                    : 'border-transparent'
                }`}
              >
                <div className="card-body p-4 flex-row items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold truncate">{expense.title}</h3>
                      {expense.expenseType === 'personal' ? (
                        <span className="badge badge-ghost badge-sm gap-1">
                          <Lock className="w-3 h-3" /> Personal
                        </span>
                      ) : (
                        <span className="badge badge-primary badge-outline badge-sm gap-1">
                          <Globe className="w-3 h-3" /> Compartido
                        </span>
                      )}
                      {expense.category && (
                        <span className="badge badge-success badge-outline badge-xs">
                          {expense.category}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-base-content/70">
                      Pagado por <strong>{expense.paidBy?.name || 'Miembro'}</strong> ·{' '}
                      {formatDate(expense.date || expense.createdAt)}
                      {expense.notes ? ` · ${expense.notes}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold text-base sm:text-lg text-primary mr-1">
                      {formatMoney(expense.amount)}
                    </span>

                    {canModify && !isConfirmingDelete && !isConfirmingEdit && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setInlineDeleteId(null);
                            setInlineEditId(expense._id);
                          }}
                          className="btn btn-ghost btn-xs btn-square text-base-content/60 hover:text-warning"
                          title="Editar gasto"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setInlineEditId(null);
                            setInlineDeleteId(expense._id);
                          }}
                          className="btn btn-ghost btn-xs btn-square text-base-content/60 hover:text-error"
                          title="Eliminar gasto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isConfirmingEdit && (
                  <div className="px-4 py-2.5 bg-warning/10 border-t border-warning/20 flex items-center justify-between text-xs text-warning">
                    <span className="font-semibold">¿Editar este gasto?</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setInlineEditId(null)}
                        className="btn btn-ghost btn-xs text-base-content"
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setInlineEditId(null);
                          onEditExpense(expense);
                        }}
                        className="btn btn-warning btn-xs"
                      >
                        Sí, editar
                      </button>
                    </div>
                  </div>
                )}

                {isConfirmingDelete && (
                  <div className="px-4 py-2.5 bg-error/10 border-t border-error/20 flex items-center justify-between text-xs text-error">
                    <span className="font-semibold">¿Eliminar este gasto?</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setInlineDeleteId(null)}
                        disabled={deleting}
                        className="btn btn-ghost btn-xs text-base-content"
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(expense._id)}
                        disabled={deleting}
                        className="btn btn-error btn-xs"
                      >
                        {deleting ? (
                          <span className="loading loading-spinner loading-xs" />
                        ) : (
                          'Sí, eliminar'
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
    </section>
  );
};