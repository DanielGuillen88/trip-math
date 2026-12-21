import { useState } from 'react';
import { UserPlus, AlertCircle, CheckCircle2, Phone } from 'lucide-react';
import { isValidPhone, ERROR_MESSAGES } from '@trip-math/com';
import { apiRequest } from '../../../services/api.js';

// Componente para invitar a un miembro al viaje mediante su número de teléfono
export const InviteMemberCard = ({ tripId, onInviteSent }) => {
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
      await onInviteSent?.();
    } catch (err) {
      setInviteError(err.message);
    } finally {
      setInviting(false);
    }
  };

  return (
    <form
      onSubmit={handleSendInvite}
      className="card bg-base-100 shadow-sm p-5 space-y-3"
    >
      <h2 className="font-bold text-xl flex items-center gap-2">
        <UserPlus className="w-4 h-4 text-primary" />
        Invitar compañero por teléfono
      </h2>

      {inviteError && (
        <div className="alert alert-error text-sm py-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{inviteError}</span>
        </div>
      )}

      {inviteSuccess && (
        <div className="alert alert-success text-sm py-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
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
  );
};