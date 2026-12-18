// Barra de confirmación inline para editar o eliminar un gasto
export const InlineConfirmBar = ({
  message,
  confirmLabel,
  variant = 'error',
  loading = false,
  onCancel,
  onConfirm,
}) => {
  const isWarning = variant === 'warning';
  const containerClass = isWarning
    ? 'bg-warning/10 border-warning/20 text-warning'
    : 'bg-error/10 border-error/20 text-error';
  const btnClass = isWarning ? 'btn-warning' : 'btn-error';

  return (
    <div
      className={`px-3.5 py-2 border-t flex items-center justify-between text-xs ${containerClass}`}
    >
      <span className="font-semibold">{message}</span>
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="btn btn-ghost btn-xs text-base-content"
        >
          No
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`btn btn-xs ${btnClass}`}
        >
          {loading ? (
            <span className="loading loading-spinner loading-xs" />
          ) : (
            confirmLabel
          )}
        </button>
      </div>
    </div>
  );
};