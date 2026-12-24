import { Link } from 'react-router-dom';
import { MapPin, Users, Calendar, Pencil, Trash2 } from 'lucide-react';
import { formatDateRange } from '@trip-math/com';

export const TripCard = ({
  trip,
  isOwner,
  activeConfirm,
  isDeleting,
  onToggleConfirm,
  onCancelConfirm,
  onConfirmEdit,
  onConfirmDelete,
}) => {
  const dateLabel = formatDateRange(trip.startDate, trip.endDate);

  return (
    <Link
      to={`/trips/${trip._id}`}
      className={`card bg-base-100 border shadow-md hover:shadow-lg transition-all ${
        activeConfirm === 'delete'
          ? 'border-error/60 ring-2 ring-error/30'
          : activeConfirm === 'edit'
          ? 'border-warning/60 ring-2 ring-warning/30'
          : 'border-transparent hover:border-primary/60 hover:-translate-y-0.5'
      }`}
    >
      <div className="card-body justify-between">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h2 className="card-title leading-snug">{trip.title}</h2>

            {isOwner && (
              <div className="flex items-center gap-1 shrink-0 -mr-2 -mt-1">
                <button
                  type="button"
                  onClick={(e) => onToggleConfirm(e, trip._id, 'edit')}
                  disabled={isDeleting}
                  className={`btn btn-xs btn-square ${
                    activeConfirm === 'edit'
                      ? 'btn-warning'
                      : 'btn-ghost text-base-content/70 hover:text-warning'
                  }`}
                  title="Editar viaje"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => onToggleConfirm(e, trip._id, 'delete')}
                  disabled={isDeleting}
                  className={`btn btn-xs btn-square ${
                    activeConfirm === 'delete'
                      ? 'btn-error'
                      : 'btn-ghost text-base-content/70 hover:text-error'
                  }`}
                  title="Eliminar viaje"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <p className="text-lg text-base-content/70 flex items-center gap-1">
            <MapPin className="w-4 h-4 text-red-500 shrink-0" />
            {trip.destination}
          </p>

          {dateLabel && (
            <p className="text-sm text-base-content/60 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              {dateLabel}
            </p>
          )}
        </div>

        {activeConfirm ? (
          <div
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className={`mt-4 pt-3 border-t flex items-center justify-between gap-2 text-sm ${
              activeConfirm === 'delete'
                ? 'border-error/30 text-error'
                : 'border-warning/30 text-warning'
            }`}
          >
            <span className="font-semibold">
              {activeConfirm === 'delete'
                ? '¿Eliminar viaje y gastos?'
                : '¿Editar este viaje?'}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onCancelConfirm}
                disabled={isDeleting}
                className="btn btn-ghost btn-xs text-base-content"
              >
                No
              </button>
              {activeConfirm === 'edit' ? (
                <button
                  type="button"
                  onClick={(e) => onConfirmEdit(e, trip)}
                  className="btn btn-warning btn-xs"
                >
                  Sí, editar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => onConfirmDelete(e, trip._id)}
                  disabled={isDeleting}
                  className="btn btn-error btn-xs"
                >
                  {isDeleting ? (
                    <span className="loading loading-spinner loading-xs" />
                  ) : (
                    'Sí, borrar'
                  )}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between mt-4 pt-3 border-t border-base-200 text-lg">
            <span className="flex items-center gap-1 text-base-content/70">
              <Users className="w-4 h-4" />
              {trip.members?.length || 1}{' '}
              {(trip.members?.length || 1) === 1 ? 'miembro' : 'miembros'}
            </span>
            <span className="font-semibold text-primary">
              {trip.budget} {trip.currency}{' '}
              <span className="text-sm font-normal text-base-content/60">/ pers.</span>
            </span>
          </div>
        )}
      </div>
    </Link>
  );
};