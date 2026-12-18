import { Lock, Globe, Pencil, Trash2, ChevronDown } from 'lucide-react';
import { InlineConfirmBar, formatTime24, getMyShareAmount } from './index.js';

export const ExpenseItemCard = ({
  expense,
  currentUserId,
  isOwner,
  formatMoney,
  isSharedExpanded,
  onToggleSharedDetails,
  isConfirmingEdit,
  isConfirmingDelete,
  deleting,
  onRequestEdit,
  onCancelEdit,
  onConfirmEdit,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}) => {
  const paidById = expense.paidBy?._id || expense.paidBy;
  const isPersonal = expense.expenseType === 'personal';
  const myShare = getMyShareAmount(expense, currentUserId);
  const canModify = paidById === currentUserId || isOwner;

  const borderClass = isConfirmingDelete
    ? 'border-error/60'
    : isConfirmingEdit
    ? 'border-warning/60'
    : 'border-primary/60';

  const priceTitle = isPersonal
    ? 'Gasto personal'
    : `Tu parte del ticket (${formatMoney(expense.amount)} en total)`;

  return (
    <div
      className={`card bg-base-100 shadow-xs border transition-all overflow-hidden ${borderClass}`}
    >
      {/* Línea principal */}
      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="text-sm font-mono text-base-content/50 shrink-0">
            {formatTime24(expense.createdAt, expense.date)}
          </span>

          <h3 className="font-semibold text-lg sm:text-base truncate">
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
              onClick={() => onToggleSharedDetails(expense._id)}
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

                    {canModify && !isConfirmingDelete && !isConfirmingEdit && (
            <>
              <button
                type="button"
                onClick={() => onRequestEdit(expense._id)}
                className="btn btn-ghost btn-xs btn-square text-base-content/60 hover:text-warning"
                title="Editar gasto"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onRequestDelete(expense._id)}
                className="btn btn-ghost btn-xs btn-square text-base-content/60 hover:text-error"
                title="Eliminar gasto"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          <span
            className={`font-bold text-lg sm:text-base mr-1 ${
              myShare === 0 ? 'text-base-content/40' : 'text-primary'
            }`}
            title={priceTitle}
          >
            {formatMoney(myShare)}
          </span>

        </div>
      </div>

      {/* Detalle desplegable para gastos compartidos */}
      {!isPersonal && isSharedExpanded && (
        <div className="px-3.5 py-2.5 bg-base-200/50 border-t border-base-200 text-sm space-y-1.5">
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
                      isMe ? 'badge-soft font-semibold' : 'badge-ghost'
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

      {/* Nota breve en gastos personales */}
      {isPersonal && expense.notes && (
        <div className="px-3.5 pb-2 -mt-1 text-sm text-base-content/60 italic">
          Nota: {expense.notes}
        </div>
      )}
      {/* Barra de confirmación inline para editar o eliminar un gasto */}
      {isConfirmingEdit && (
        <InlineConfirmBar
          variant="warning"
          message="¿Editar este gasto?"
          confirmLabel="Sí, editar"
          onCancel={onCancelEdit}
          onConfirm={() => onConfirmEdit(expense)}
        />
      )}

      {isConfirmingDelete && (
        <InlineConfirmBar
          variant="error"
          message="¿Eliminar este gasto?"
          confirmLabel="Sí, eliminar"
          loading={deleting}
          onCancel={onCancelDelete}
          onConfirm={() => onConfirmDelete(expense._id)}
        />
      )}
    </div>
  );
};