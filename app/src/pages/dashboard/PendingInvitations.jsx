import { MailCheck, Check, X } from 'lucide-react';

export const PendingInvitations = ({ invitations, onRespond }) => {
  if (!invitations.length) return null;

  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold flex items-center gap-2">
        <MailCheck className="w-5 h-5 text-secondary" />
        Invitaciones pendientes ({invitations.length})
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {invitations.map((inv) => (
          <div
            key={inv._id}
            className="card bg-base-100 shadow-sm border border-secondary/30"
          >
            <div className="card-body p-4 flex-row items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="font-bold truncate">{inv.trip?.title}</h3>
                <p className="text-sm text-base-content/70">
                  Destino: {inv.trip?.destination} - Invita {inv.invitedBy?.name}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => onRespond(inv._id, 'accept')}
                  className="btn btn-success btn-sm btn-square"
                  title="Aceptar"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onRespond(inv._id, 'reject')}
                  className="btn btn-error btn-outline btn-sm btn-square"
                  title="Rechazar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};