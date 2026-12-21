import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { InviteMemberCard, ActiveMembersList, InvitationsList } from './index.js';

export const TripMembersTab = ({
  tripId,
  membersList,
  ownerId,
  isOwner,
  currentUserId,
  invitations,
  memberBalances = [],
  formatMoney = (val) => `${Number(val || 0).toFixed(2)} €`,
  onInviteSent,
  onRemoveMember,
  onLeaveTrip,
  onCancelInvitation,
}) => {
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);
  const [confirmCancelInvId, setConfirmCancelInvId] = useState(null);
  const [processingId, setProcessingId] = useState(null);
  const [actionError, setActionError] = useState('');

  const handleConfirmRemoveMember = async (memberId) => {
    setActionError('');
    setProcessingId(memberId);
    try {
      await onRemoveMember?.(memberId);
      setConfirmRemoveId(null);
    } catch (err) {
      setActionError(err.message || 'No se pudo quitar al participante.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleConfirmLeaveTrip = async () => {
    setActionError('');
    setProcessingId(currentUserId);
    try {
      await onLeaveTrip?.();
      setConfirmRemoveId(null);
    } catch (err) {
      setActionError(err.message || 'No se pudo abandonar el viaje.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleConfirmCancelInvitation = async (invitationId) => {
    setActionError('');
    setProcessingId(invitationId);
    try {
      await onCancelInvitation?.(invitationId);
      setConfirmCancelInvId(null);
    } catch (err) {
      setActionError(err.message || 'No se pudo cancelar la invitación.');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <section className="space-y-6">
      {/* Creador del viaje puede invitar a nuevos miembros mediante su número de teléfono  */}
      {isOwner && (
        <InviteMemberCard tripId={tripId} onInviteSent={onInviteSent} />
      )}

      {actionError && (
        <div className="alert alert-error text-sm py-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}
      {/* Miembros activos del viaje */}
      <ActiveMembersList
        membersList={membersList}
        ownerId={ownerId}
        isOwner={isOwner}
        currentUserId={currentUserId}
        memberBalances={memberBalances}
        formatMoney={formatMoney}
        confirmRemoveId={confirmRemoveId}
        processingId={processingId}
        canRemoveCallback={Boolean(onRemoveMember)}
        canLeaveCallback={Boolean(onLeaveTrip)}
        onRequestConfirm={(id) => {
          setActionError('');
          setConfirmCancelInvId(null);
          setConfirmRemoveId(id);
        }}
        onCancelConfirm={() => setConfirmRemoveId(null)}
        onConfirmRemove={handleConfirmRemoveMember}
        onConfirmLeave={handleConfirmLeaveTrip}
      />
      {/* Creador del viaje puede ver la lista de invitaciones enviadas y cancelarlas */}
      {isOwner && (
        <InvitationsList
          invitations={invitations}
          confirmCancelInvId={confirmCancelInvId}
          processingId={processingId}
          canCancelCallback={Boolean(onCancelInvitation)}
          onRequestConfirm={(id) => {
            setActionError('');
            setConfirmRemoveId(null);
            setConfirmCancelInvId(id);
          }}
          onCancelConfirm={() => setConfirmCancelInvId(null)}
          onConfirmCancel={handleConfirmCancelInvitation}
        />
      )}
    </section>
  );
};