import { useState } from 'react';
import {
  Lock,
  Globe,
  Pencil,
  Trash2,
  Search,
  X,
  ChevronDown,
  Calendar,
} from 'lucide-react';
import { EXPENSE_CATEGORIES, getTodayLocal } from '@trip-math/com';

const normalizeText = (text = '') =>
  text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

// Obtiene clave YYYY-MM-DD en hora local para agrupar por día
const getDateKey = (dateInput) => {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Etiqueta legible para la cabecera de cada acordeón
const formatDayHeading = (dateKey) => {
  const todayKey = getTodayLocal();
  const [year, month, day] = dateKey.split('-');
  const shortDate = `${day}/${month}/${year.slice(-2)}`;

  if (dateKey === todayKey) {
    return `Hoy · ${shortDate}`;
  }

  const d = new Date(Number(year), Number(month) - 1, Number(day));
  const weekday = d.toLocaleDateString('es-ES', { weekday: 'long' });
  const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return `${capitalized} · ${shortDate}`;
};

// Solo hora en formato 24h (HH:mm)
const formatTime24 = (createdAtValue, fallbackDate) => {
  const timeSource = new Date(createdAtValue || fallbackDate);
  if (Number.isNaN(timeSource.getTime())) return '';
  const hours = String(timeSource.getHours()).padStart(2, '0');
  const minutes = String(timeSource.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

// Comprueba si el usuario actual forma parte de un gasto compartido (o lo pagó)
const isInvolvedInSharedExpense = (expense, currentUserId) => {
  const paidById = expense.paidBy?._id || expense.paidBy;
  if (paidById === currentUserId) return true;

  return (expense.splits || []).some(
    (s) => (s.user?._id || s.user) === currentUserId
  );
};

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

  // Acordeones de días toggled manualmente { [dateKey]: boolean }
  const [toggledDays, setToggledDays] = useState({});
  // Gastos compartidos desplegados para ver pagador y reparto { [expenseId]: boolean }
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

  // Desglose por categorías basado en MI parte correspondiente
  const categoryTotalsMap = filteredExpenses.reduce((acc, exp) => {
    const cat = exp.category || 'Otros';
    const myShare = getMyShareAmount(exp, currentUserId);
    acc[cat] = (acc[cat] || 0) + myShare;
    return acc;
  }, {});

  const categoryBreakdown = Object.entries(categoryTotalsMap)
    .map(([category, total]) => ({ category, total }))
    .filter(({ total }) => total > 0)
    .sort((a, b) => b.total - a.total);

  const filteredTotalAmount = categoryBreakdown.reduce(
    (acc, item) => acc + item.total,
    0
  );

  // Agrupación de gastos por día (ordenados del más reciente al más antiguo)
  const groupedByDayMap = filteredExpenses.reduce((acc, exp) => {
    const key = getDateKey(exp.date || exp.createdAt) || 'sin-fecha';
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(exp);
    return acc;
  }, {});

  const dayGroups = Object.entries(groupedByDayMap)
    .sort(([keyA], [keyB]) => keyB.localeCompare(keyA))
    .map(([dateKey, items]) => {
      const dayMyTotal = items.reduce(
        (sum, item) => sum + getMyShareAmount(item, currentUserId),
        0
      );
      const sortedItems = [...items].sort(
        (a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date)
      );
      return { dateKey, items: sortedItems, dayMyTotal };
    });

  // Día abierto por defecto: hoy si tiene gastos, o en su defecto el último día con gastos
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
            Todos ({visibleExpenses.length})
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

      {/* Desglose visual por categorías (sobre mi gasto real) */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
              Mi desglose por categoría (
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
              Añade algún gasto para ver tu reparto por categorías.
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

      {/* Listado de gastos agrupados por día (acordeón) */}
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
                {/* Cabecera del acordeón del día */}
                <button
                  type="button"
                  onClick={() => toggleDay(dateKey)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 bg-base-100 hover:bg-base-200/60 transition-colors"
                >
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <Calendar className="w-4 h-4 text-primary shrink-0" />
                    <span>{formatDayHeading(dateKey)}</span>
                    <span className="badge badge-ghost badge-xs font-normal">
                      {items.length} {items.length === 1 ? 'gasto' : 'gastos'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-semibold text-base-content/80">
                      {formatMoney(dayMyTotal)}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-base-content/60 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                </button>

                {/* Gastos de ese día */}
                {isOpen && (
                  <div className="p-2.5 sm:p-3 space-y-2 border-t border-base-200/80">
                    {items.map((expense) => {
                      const paidById = expense.paidBy?._id || expense.paidBy;
                      const isPersonal = expense.expenseType === 'personal';
                      const myShare = getMyShareAmount(expense, currentUserId);
                      const canModify = paidById === currentUserId || isOwner;
                      const isConfirmingDelete = inlineDeleteId === expense._id;
                      const isConfirmingEdit = inlineEditId === expense._id;
                      const isSharedExpanded = Boolean(expandedSharedIds[expense._id]);

                      return (
                        <div
                          key={expense._id}
                          className={`card bg-base-100 shadow-xs border transition-all overflow-hidden ${
                            isConfirmingDelete
                              ? 'border-error/60'
                              : isConfirmingEdit
                              ? 'border-warning/60'
                              : 'border-base-200'
                          }`}
                        >
                          {/* Línea principal simplificada */}
                          <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 flex-wrap min-w-0">
                              <span className="text-xs font-mono text-base-content/50 shrink-0">
                                {formatTime24(expense.createdAt, expense.date)}
                              </span>

                              <h3 className="font-semibold text-sm sm:text-base truncate">
                                {expense.title}
                              </h3>

                              {expense.category && (
                                <span className="badge badge-success badge-outline badge-xs">
                                  {expense.category}
                                </span>
                              )}

                              {isPersonal ? (
                                <span className="badge badge-ghost badge-xs gap-1">
                                  <Lock className="w-2.5 h-2.5" /> Personal
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => toggleSharedDetails(expense._id)}
                                  className={`badge badge-xs gap-1 cursor-pointer transition-colors ${
                                    isSharedExpanded
                                      ? 'badge-primary text-primary-content'
                                      : 'badge-primary badge-outline hover:badge-primary'
                                  }`}
                                  title="Ver quién pagó y el reparto"
                                >
                                  <Globe className="w-2.5 h-2.5" />
                                  Compartido
                                  <ChevronDown
                                    className={`w-2.5 h-2.5 transition-transform ${
                                      isSharedExpanded ? 'rotate-180' : ''
                                    }`}
                                  />
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`font-bold text-sm sm:text-base mr-1 ${
                                  myShare === 0 ? 'text-base-content/40' : 'text-primary'
                                }`}
                                title={
                                  isPersonal
                                    ? 'Gasto personal'
                                    : `Tu parte del ticket (${formatMoney(expense.amount)} en total)`
                                }
                              >
                                {formatMoney(myShare)}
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
                                    <Pencil className="w-3.5 h-3.5" />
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
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Detalle desplegable para gastos compartidos */}
                          {!isPersonal && isSharedExpanded && (
                            <div className="px-3.5 py-2.5 bg-base-200/50 border-t border-base-200 text-xs space-y-1.5">
                              <p className="text-base-content/80">
                                <span className="text-base-content/60">Pagado por:</span>{' '}
                                <strong>{expense.paidBy?.name || 'Miembro'}</strong>{' '}
                                <span className="text-base-content/50">
                                  (Total ticket: {formatMoney(expense.amount)})
                                </span>
                              </p>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-base-content/60">Compartido con:</span>
                                {(expense.splits || []).length === 0 ? (
                                  <span className="text-base-content/50">Sin reparto</span>
                                ) : (
                                  (expense.splits || []).map((split, idx) => {
                                    const splitUserId = split.user?._id || split.user;
                                    const splitUserName = split.user?.name || 'Miembro';
                                    const isMe = splitUserId === currentUserId;

                                    return (
                                      <span
                                        key={splitUserId || idx}
                                        className={`badge badge-xs py-2 ${
                                          isMe ? 'badge-primary badge-soft font-semibold' : 'badge-ghost'
                                        }`}
                                      >
                                        {splitUserName}: {formatMoney(split.amount)}
                                      </span>
                                    );
                                  })
                                )}
                              </div>

                              {expense.notes && (
                                <p className="text-base-content/60 italic pt-0.5">
                                  Nota: {expense.notes}
                                </p>
                              )}
                            </div>
                          )}

                          {/* Nota breve en gastos personales si tiene */}
                          {isPersonal && expense.notes && (
                            <div className="px-3.5 pb-2 -mt-1 text-xs text-base-content/60 italic">
                              {expense.notes}
                            </div>
                          )}

                          {isConfirmingEdit && (
                            <div className="px-3.5 py-2 bg-warning/10 border-t border-warning/20 flex items-center justify-between text-xs text-warning">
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
                            <div className="px-3.5 py-2 bg-error/10 border-t border-error/20 flex items-center justify-between text-xs text-error">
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
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};