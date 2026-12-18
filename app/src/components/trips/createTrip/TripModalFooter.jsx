// Pie de modal para crear o editar un viaje
export const TripModalFooter = ({
  confirmStep,
  isEditing,
  submitting,
  onCancelConfirm,
  onConfirmDiscard,
  onConfirmSave,
  onRequestClose,
}) => {
  if (confirmStep === 'discard') {
    return (
      <div className="pt-4 mt-2 border-t border-warning/30 flex items-center justify-between gap-2">
        <span className="text-lg font-medium text-warning">
          ¿Salir sin guardar los cambios?
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCancelConfirm}
            className="btn btn-sm btn-ghost"
          >
            Seguir editando
          </button>
          <button
            type="button"
            onClick={onConfirmDiscard}
            className="btn btn-sm btn-warning"
          >
            Salir sin guardar
          </button>
        </div>
      </div>
    );
  }

  if (confirmStep === 'save') {
    return (
      <div className="pt-4 mt-2 border-t border-warning/30 flex items-center justify-between gap-2">
        <span className="text-lg font-medium text-warning">
          ¿Guardar estos cambios?
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onCancelConfirm}
            disabled={submitting}
            className="btn btn-sm btn-ghost"
          >
            No
          </button>
          <button
            type="button"
            onClick={onConfirmSave}
            disabled={submitting}
            className="btn btn-sm btn-warning"
          >
            {submitting ? (
              <span className="loading loading-spinner loading-xs" />
            ) : (
              'Sí, guardar'
            )}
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
      <button type="submit" disabled={submitting} className="btn btn-primary">
        {submitting ? (
          <span className="loading loading-spinner loading-sm" />
        ) : isEditing ? (
          'Guardar cambios'
        ) : (
          'Crear viaje'
        )}
      </button>
    </div>
  );
};