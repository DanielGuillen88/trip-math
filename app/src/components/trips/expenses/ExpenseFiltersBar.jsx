import { Search, X } from 'lucide-react';
import { EXPENSE_CATEGORIES } from '@trip-math/com';

// Barra de filtros para la pestaña de gastos: tipo de gasto, búsqueda y categoría
export const ExpenseFiltersBar = ({
  visibleCount,
  expenseFilter,
  setExpenseFilter,
  searchQuery,
  setSearchQuery,
  categoryFilter,
  setCategoryFilter,
}) => (
  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
    <div className="join shrink-0">
        {/* Botones de filtro por tipo de gasto: Todos, Compartidos, Personales */}
      <button
        type="button"
        onClick={() => setExpenseFilter('all')}
        className={`btn btn-xs text-lg sm:btn-sm join-item ${
          expenseFilter === 'all' ? 'btn-primary' : 'bg-base-100'
        }`}
      >
        Todos ({visibleCount})
      </button>
      <button
        type="button"
        onClick={() => setExpenseFilter('shared')}
        className={`btn btn-xs text-lg sm:btn-sm join-item ${
          expenseFilter === 'shared' ? 'btn-primary' : 'bg-base-100'
        }`}
      >
        Compartidos
      </button>
      <button
        type="button"
        onClick={() => setExpenseFilter('personal')}
        className={`btn btn-xs text-lg sm:btn-sm join-item ${
          expenseFilter === 'personal' ? 'btn-primary' : 'bg-base-100'
        }`}
      >
        Personales
      </button>
    </div>
    {/* Barra de busqueda de concepto, nota y usuario  */}
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 grow md:justify-end">
      <label className="input input-bordered input-xs sm:input-sm bg-base-100 flex items-center gap-2 w-full sm:max-w-xs">
        <Search className="w-4 h-4 text-base-content/50 shrink-0" />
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
    
    {/* Filtro por categoría de gasto */}
      <select
        aria-label="Filtrar por categoría"
        className="select select-bordered select-sm sm:select-sm bg-base-100 w-full sm:w-44"
        value={categoryFilter}
        onChange={(e) => setCategoryFilter(e.target.value)}
      >
        <option value="all">Todas</option>
        {EXPENSE_CATEGORIES.map((cat) => (
          <option key={cat} value={cat}>
            {cat}
          </option>
        ))}
      </select>
    </div>
  </div>
);