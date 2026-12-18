import { useState } from 'react';
import { ChevronDown, Calendar } from 'lucide-react';
import { getTodayLocal } from '@trip-math/com';
import { normalizeText, formatDayHeading, isInvolvedInSharedExpense, groupExpensesByDay, ExpenseFiltersBar, ExpenseItemCard } from './index.js';

export const TripExpensesTab = ({
  expenses,
  currentUserId,
  isOwner,
  formatMoney,
  onEditExpense,
  onDeleteExpense,
}) => {
  const [expenseFilter, setExpenseFilter] = useState('all'); // 'all' | 'shared' | 'personal'
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [toggledDays, setToggledDays] = useState({});
  const [expandedSharedIds, setExpandedSharedIds] = useState({});

  const [inlineEditId, setInlineEditId] = useState(null);
  const [inlineDeleteId, setInlineDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Lista base: excluye gastos compartidos en los que el usuario no participa ni pagó
  const visibleExpenses = expenses.filter((exp) => {
    if (exp.expenseType === 'shared') {
      return isInvolvedInSharedExpense(exp, currentUserId);
    }
    return true;
  });

  const filteredExpenses = visibleExpenses.filter((exp) => {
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

  const dayGroups = groupExpensesByDay(filteredExpenses, currentUserId);

  const todayKey = getTodayLocal();
  const defaultOpenDayKey = dayGroups.some((g) => g.dateKey === todayKey)
    ? todayKey
    : dayGroups[0]?.dateKey || null;

  const isDayOpen = (dateKey) => {
    if (Object.prototype.hasOwnProperty.call(toggledDays, dateKey)) {
      return toggledDays[dateKey];
    }
    return dateKey === defaultOpenDayKey;
  };

  const toggleDay = (dateKey) => {
    setToggledDays((prev) => ({
      ...prev,
      [dateKey]: !isDayOpen(dateKey),
    }));
  };

  const toggleSharedDetails = (expenseId) => {
    setExpandedSharedIds((prev) => ({
      ...prev,
      [expenseId]: !prev[expenseId],
    }));
  };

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
      <ExpenseFiltersBar
        visibleCount={visibleExpenses.length}
        expenseFilter={expenseFilter}
        setExpenseFilter={setExpenseFilter}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
      />

      {dayGroups.length === 0 ? (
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
        <div className="space-y-3">
          {dayGroups.map(({ dateKey, items, dayMyTotal }) => {
            const isOpen = isDayOpen(dateKey);

            return (
              <div
                key={dateKey}
                className="rounded-2xl bg-base-100/70 border border-base-300/60 overflow-hidden shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => toggleDay(dateKey)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 bg-base-100 hover:bg-base-200/60 transition-colors"
                >
                  <div className="flex items-center gap-2 text-lg font-bold">
                    <Calendar className="w-4 h-4 text-primary shrink-0" />
                    <span>{formatDayHeading(dateKey)}</span>
                    <span className="badge badge-ghost badge-xs font-normal">
                      {items.length} {items.length === 1 ? 'gasto' : 'gastos'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-lg font-semibold text-base-content/80">
                      {formatMoney(dayMyTotal)}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-base-content/60 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                </button>

                {isOpen && (
                  <div className="p-2.5 sm:p-3 space-y-2 border-t border-base-200/80">
                    {items.map((expense) => (
                      <ExpenseItemCard
                        key={expense._id}
                        expense={expense}
                        currentUserId={currentUserId}
                        isOwner={isOwner}
                        formatMoney={formatMoney}
                        isSharedExpanded={Boolean(expandedSharedIds[expense._id])}
                        onToggleSharedDetails={toggleSharedDetails}
                        isConfirmingEdit={inlineEditId === expense._id}
                        isConfirmingDelete={inlineDeleteId === expense._id}
                        deleting={deleting}
                        onRequestEdit={(id) => {
                          setInlineDeleteId(null);
                          setInlineEditId(id);
                        }}
                        onCancelEdit={() => setInlineEditId(null)}
                        onConfirmEdit={(exp) => {
                          setInlineEditId(null);
                          onEditExpense(exp);
                        }}
                        onRequestDelete={(id) => {
                          setInlineEditId(null);
                          setInlineDeleteId(id);
                        }}
                        onCancelDelete={() => setInlineDeleteId(null)}
                        onConfirmDelete={handleConfirmDelete}
                      />
                    ))}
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