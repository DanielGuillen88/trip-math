// Pie de modal para confirmacion de descartar o guardar cambios en el formulario de gasto
export const ExpenseModalFooter = ({
  confirmDiscard,
  isEditing,
  submitting,
  onCancelDiscard,
  onConfirmDiscard,
  onRequestClose,
}) => {
  if (confirmDiscard) {
    return (
      <div className="pt-4 mt-2 border-t border-warning/30 flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-warning">
          ¿Descartar los cambios?
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCancelDiscard}
            className="btn btn-sm btn-ghost"
          >
            Seguir editando
          </button>
          <button
            type="button"
            onClick={onConfirmDiscard}
            className="btn btn-sm btn-warning"
          >
            Sí, salir
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-action pt-2">
      <button
        type="button"
        onClick={onRequestClose}
        disabled={submitting}
        className="btn btn-ghost"
      >
        Cancelar
      </button>
      <button
        type="submit"
        disabled={submitting}
        className={`btn ${isEditing ? 'btn-warning' : 'btn-primary'}`}
      >
        {submitting ? (
          <span className="loading loading-spinner loading-sm" />
        ) : isEditing ? (
          'Guardar cambios'
        ) : (
          'Guardar gasto'
        )}
      </button>
    </div>
  );
};