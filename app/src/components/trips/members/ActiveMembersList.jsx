import { Trash2, LogOut } from 'lucide-react';

// Lista de miembros ya activos del viaje, con boton para eliminar
export const ActiveMembersList = ({
  membersList,
  ownerId,
  isOwner,
  currentUserId,
  memberBalances = [],
  formatMoney,
  confirmRemoveId,
  processingId,
  canRemoveCallback,
  canLeaveCallback,
  onRequestConfirm,
  onCancelConfirm,
  onConfirmRemove,
  onConfirmLeave,
}) => {
  const getMemberNetBalance = (userId) => {
    const entry = memberBalances.find(
      (b) => (b.user?._id || b.userId || b._id) === userId
    );
    return Number(entry?.netBalance ?? entry?.balance ?? 0);
  };

  return (
    <div className="card bg-base-100 shadow-sm">
      <div className="card-body p-5 space-y-3">
        <h2 className="font-bold text-xl">Participantes activos</h2>
        <div className="divide-y divide-base-200">
          {membersList.map((member) => {
            const u = member.user || member;
            const isTripOwner = u._id === ownerId;
            const isSelf = u._id === currentUserId;

            const canRemove = isOwner && !isTripOwner && canRemoveCallback;
            const canLeave = !isTripOwner && isSelf && canLeaveCallback;

            const isConfirming = confirmRemoveId === u._id;
            const isBusy = processingId === u._id;
            const netBalance = getMemberNetBalance(u._id);
            const hasPendingBalance = Math.abs(netBalance) > 0.01;

            return (
              <div key={u._id} className="py-3 space-y-2">
                <div className="flex text-lg items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">
                      {u.name} {isSelf ? '(Tú)' : ''}
                    </p>
                    {u.phone && (
                      <p className="text-sm text-base-content/60">{u.phone}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isTripOwner && (
                      <span className="badge text-sm badge-primary badge-sm">
                        Organizador
                      </span>
                    )}

                    {canRemove && !isConfirming && (
                      <button
                        type="button"
                        onClick={() => onRequestConfirm(u._id)}
                        className="btn btn-ghost btn-xs btn-square text-base-content/60 hover:text-error"
                        title={`Quitar a ${u.name} del viaje`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}

                    {canLeave && !isConfirming && (
                      <button
                        type="button"
                        onClick={() => onRequestConfirm(u._id)}
                        className="btn btn-ghost btn-xs gap-1 text-error hover:bg-error/10"
                        title="Abandonar este viaje"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Abandonar</span>
                      </button>
                    )}
                  </div>
                </div>

                {isConfirming && (
                  <div
                    className={`px-3 py-2 rounded-xl border text-xs sm:text-sm space-y-2 ${
                      hasPendingBalance
                        ? 'bg-warning/10 border-warning/30 text-warning'
                        : 'bg-error/10 border-error/20 text-error'
                    }`}
                  >
                    {hasPendingBalance ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <span>
                          {isSelf ? (
                            <>
                              Tienes un balance pendiente de{' '}
                              <strong>{formatMoney(Math.abs(netBalance))}</strong>.
                              Salda tus cuentas antes de abandonar el viaje para
                              evitar descuadres.
                            </>
                          ) : (
                            <>
                              <strong>{u.name}</strong> tiene un balance pendiente de{' '}
                              <strong>{formatMoney(Math.abs(netBalance))}</strong>.
                              Salda sus cuentas antes de quitarlo para evitar
                              descuadres.
                            </>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={onCancelConfirm}
                          className="btn btn-ghost btn-xs text-base-content shrink-0"
                        >
                          Entendido
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">
                          {isSelf
                            ? '¿Seguro que quieres abandonar este viaje?'
                            : `¿Quitar a ${u.name} de este viaje?`}
                        </span>
                        <div className="flex gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={onCancelConfirm}
                            disabled={isBusy}
                            className="btn btn-ghost btn-xs text-base-content"
                          >
                            No
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              isSelf ? onConfirmLeave() : onConfirmRemove(u._id)
                            }
                            disabled={isBusy}
                            className="btn btn-error btn-xs"
                          >
                            {isBusy ? (
                              <span className="loading loading-spinner loading-xs" />
                            ) : isSelf ? (
                              'Sí, abandonar'
                            ) : (
                              'Sí, quitar'
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};