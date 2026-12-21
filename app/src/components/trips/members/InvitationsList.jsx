import { Trash2 } from 'lucide-react';

// lista de invitaciones enviadas, con boton para cancelar
export const InvitationsList = ({
  invitations,
  confirmCancelInvId,
  processingId,
  canCancelCallback,
  onRequestConfirm,
  onCancelConfirm,
  onConfirmCancel,
}) => {
  if (!invitations.length) return null;

  return (
    <div className="card bg-base-100 shadow-sm">
      <div className="card-body p-5 space-y-3">
        <h2 className="font-bold text-xl">Invitaciones enviadas</h2>
        <div className="divide-y divide-base-200">
          {invitations.map((inv) => {
            const phone = inv.invitedPhone || inv.invitedUser?.phone;
            const isAccepted = inv.status === 'accepted';
            const isPending = inv.status === 'pending';
            const primaryLabel = isAccepted
              ? inv.invitedUser?.name || phone || 'Invitado'
              : phone
              ? `Invitado: ${phone}`
              : 'Invitado';

            const canCancel = isPending && canCancelCallback;
            const isConfirming = confirmCancelInvId === inv._id;
            const isBusy = processingId === inv._id;

            return (
              <div key={inv._id} className="py-2.5 space-y-2">
                <div className="flex items-center justify-between text-lg gap-2">
                  <div>
                    <p className="font-medium">{primaryLabel}</p>
                    {isAccepted && phone && (
                      <p className="text-sm text-base-content/60">{phone}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`badge text-sm badge-sm ${
                        isAccepted
                          ? 'badge-success'
                          : inv.status === 'rejected'
                          ? 'badge-error'
                          : 'badge-warning'
                      }`}
                    >
                      {isAccepted
                        ? 'Aceptada'
                        : inv.status === 'rejected'
                        ? 'Rechazada'
                        : 'Pendiente'}
                    </span>

                    {canCancel && !isConfirming && (
                      <button
                        type="button"
                        onClick={() => onRequestConfirm(inv._id)}
                        className="btn btn-ghost btn-xs btn-square text-base-content/60 hover:text-error"
                        title="Cancelar invitación"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {isConfirming && (
                  <div className="px-3 py-2 rounded-xl bg-error/10 border border-error/20 flex items-center justify-between text-xs sm:text-sm text-error">
                    <span className="font-semibold">
                      ¿Cancelar esta invitación?
                    </span>
                    <div className="flex gap-1.5">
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
                        onClick={() => onConfirmCancel(inv._id)}
                        disabled={isBusy}
                        className="btn btn-error btn-xs"
                      >
                        {isBusy ? (
                          <span className="loading loading-spinner loading-xs" />
                        ) : (
                          'Sí, cancelar'
                        )}
                      </button>
                    </div>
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