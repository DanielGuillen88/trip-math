import { useState } from 'react';
import { UserPlus, AlertCircle, CheckCircle2, Phone } from 'lucide-react';
import { isValidPhone, ERROR_MESSAGES } from '@trip-math/com';
import { apiRequest } from '../../services/api.js';

export const TripMembersTab = ({
  tripId,
  membersList,
  ownerId,
  isOwner,
  currentUserId,
  invitations,
  onInviteSent,
}) => {
  const [invitePhone, setInvitePhone] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [inviteSuccess, setInviteSuccess] = useState('');
  const [inviting, setInviting] = useState(false);

  const handleSendInvite = async (e) => {
    e.preventDefault();
    setInviteError('');
    setInviteSuccess('');

    if (!isValidPhone(invitePhone)) {
      setInviteError(ERROR_MESSAGES.AUTH.INVALID_PHONE);
      return;
    }

    setInviting(true);
    try {
      await apiRequest('/invitations', {
        method: 'POST',
        body: { tripId, phone: invitePhone },
      });
      setInvitePhone('');
      setInviteSuccess('Invitación enviada correctamente.');
      await onInviteSent();
    } catch (err) {
      setInviteError(err.message);
    } finally {
      setInviting(false);
    }
  };

  return (
    <section className="space-y-6">
      {isOwner && (
        <form
          onSubmit={handleSendInvite}
          className="card bg-base-100 shadow-sm p-5 space-y-3"
        >
          <h2 className="font-bold text-base text-xl flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-primary" />
            Invitar compañero por teléfono
          </h2>

          {inviteError && (
            <div className="alert alert-error text-sm py-2">
              <AlertCircle className="w-4 h-4" />
              <span>{inviteError}</span>
            </div>
          )}

          {inviteSuccess && (
            <div className="alert alert-success text-sm py-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{inviteSuccess}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            <div className="input input-bordered input-sm flex items-center gap-2 grow">
              <Phone className="w-4 h-4 text-base-content/50" />
              <input
                type="tel"
                placeholder="+34600112233"
                className="grow"
                value={invitePhone}
                onChange={(e) => setInvitePhone(e.target.value)}
                disabled={inviting}
              />
            </div>
            <button
              type="submit"
              disabled={inviting}
              className="btn text-sm btn-primary btn-sm"
            >
              {inviting ? (
                <span className="loading loading-spinner loading-xs" />
              ) : (
                'Enviar invitación'
              )}
            </button>
          </div>
        </form>
      )}

      <div className="card bg-base-100 shadow-sm">
        <div className="card-body p-5 space-y-3">
          <h2 className="font-bold text-xl text-base">Participantes activos</h2>
          <div className="divide-y divide-base-200">
            {membersList.map((member) => {
              const u = member.user || member;
              const isTripOwner = u._id === ownerId;
              return (
                <div
                  key={u._id}
                  className="py-3 flex text-lg items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-medium">
                      {u.name} {u._id === currentUserId ? '(Tú)' : ''}
                    </p>
                    {u.phone && (
                      <p className="text-sm text-base-content/60">{u.phone}</p>
                    )}
                  </div>
                  {isTripOwner && (
                    <span className="badge text-sm badge-primary badge-sm">
                      Organizador
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {isOwner && invitations.length > 0 && (
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body p-5 space-y-3">
            <h2 className="font-bold text-xl text-base">Invitaciones enviadas</h2>
            <div className="divide-y divide-base-200">
              {invitations.map((inv) => {
                
                const phone = inv.invitedPhone || inv.invitedUser?.phone;
                const isAccepted = inv.status === 'accepted';
                const primaryLabel = isAccepted
                  ? inv.invitedUser?.name || phone || 'Invitado'
                  : phone
                  ? `Invitado: ${phone}`
                  : 'Invitado';

                return (
                  <div
                    key={inv._id}
                    className="py-2.5 flex items-center justify-between text-lg"
                  >
                    <div>
                      <p className="font-medium">{primaryLabel}</p>
                        {isAccepted && phone && (
                          <p className="text-sm text-base-content/60">{phone}</p>
                        )}
                    </div>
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
                  </div>
                );
              })}

            </div>
          </div>
        </div>
      )}
    </section>
  );
};