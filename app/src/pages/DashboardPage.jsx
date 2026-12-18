import { useEffect, useState } from 'react';
import { MapPin, Users, MailCheck, Check, X, Plus, Calendar, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Navbar } from '../components/layout/Navbar.jsx';
import { CreateTripModal } from '../components/trips/createTrip';

export const DashboardPage = () => {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tripToEdit, setTripToEdit] = useState(null);
  const [inlineConfirm, setInlineConfirm] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchData = async () => {
    try {
      const [tripsData, invData] = await Promise.all([
        apiRequest('/trips'),
        apiRequest('/invitations/me'),
      ]);
      setTrips(tripsData);
      setInvitations(invData);
    } catch (error) {
      console.error('Error cargando dashboard:', error.message);
    } finally {
      setLoading(false);
    }
  };

useEffect(() => {
  let isMounted = true;

  const initDashboard = async () => {
    try {
      const [tripsData, invData] = await Promise.all([
        apiRequest('/trips'),
        apiRequest('/invitations/me'),
      ]);
      if (isMounted) {
        setTrips(tripsData);
        setInvitations(invData);
      }
    } catch (error) {
      console.error('Error cargando dashboard:', error.message);
    } finally {
      if (isMounted) setLoading(false);
    }
  };

  initDashboard();
  return () => {
    isMounted = false;
  };
}, []);

  const handleRespondInvitation = async (invitationId, action) => {
    try {
      await apiRequest(`/invitations/${invitationId}/respond`, {
        method: 'PATCH',
        body: { action },
      });
      await fetchData();
    } catch (error) {
      alert(error.message);
    }
  };

  const openCreateModal = () => {
    setInlineConfirm(null);
    setTripToEdit(null);
    setIsModalOpen(true);
  };

  const toggleInlineConfirm = (e, tripId, type) => {
    e.preventDefault();
    e.stopPropagation();
    setInlineConfirm((prev) =>
      prev?.tripId === tripId && prev?.type === type ? null : { tripId, type }
    );
  };

  const cancelInlineConfirm = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setInlineConfirm(null);
  };

  const confirmEditTrip = (e, trip) => {
    e.preventDefault();
    e.stopPropagation();
    setInlineConfirm(null);
    setTripToEdit(trip);
    setIsModalOpen(true);
  };

  const confirmDeleteTrip = async (e, tripId) => {
    e.preventDefault();
    e.stopPropagation();
    setDeletingId(tripId);
    try {
      await apiRequest(`/trips/${tripId}`, { method: 'DELETE' });
      setTrips((prev) => prev.filter((t) => t._id !== tripId));
      setInlineConfirm(null);
    } catch (error) {
      alert(error.message);
    } finally {
      setDeletingId(null);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setTripToEdit(null);
  };

  const handleTripCreated = (newTrip) => {
    setTrips((prev) => [newTrip, ...prev]);
  };

  const handleTripUpdated = (updatedTrip) => {
    setTrips((prev) =>
      prev.map((t) => (t._id === updatedTrip._id ? updatedTrip : t))
    );
  };

  const formatDateRange = (startDate, endDate) => {
    if (!startDate && !endDate) return null;
    const fmt = (d) =>
      new Date(d).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
    if (startDate && endDate) return `${fmt(startDate)} – ${fmt(endDate)}`;
    if (startDate) return `Desde ${fmt(startDate)}`;
    return `Hasta ${fmt(endDate)}`;
  };

  return (
    <div className="min-h-screen bg-base-200">
      <Navbar />

      <main className="max-w-5xl mx-auto p-4 sm:p-8 space-y-8">
        {/* Invitaciones pendientes */}
        {invitations.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <MailCheck className="w-5 h-5 text-secondary" />
              Invitaciones pendientes ({invitations.length})
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {invitations.map((inv) => (
                <div key={inv._id} className="card bg-base-100 shadow-sm border border-secondary/30">
                  <div className="card-body p-4 flex-row items-center justify-between gap-4">
                    <div>
                      <h3 className="font-bold">{inv.trip?.title}</h3>
                      <p className="text-sm text-base-content/70">
                        Destino: {inv.trip?.destination} · Invita {inv.invitedBy?.name}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRespondInvitation(inv._id, 'accept')}
                        className="btn btn-success btn-sm btn-square"
                        title="Aceptar"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleRespondInvitation(inv._id, 'reject')}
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
        )}

        {/* Listado de viajes */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold">Mis Viajes</h1>
            <button
              onClick={openCreateModal}
              className="btn btn-primary text-lg btn-sm sm:btn-md gap-2"
            >
              <Plus className="w-4 h-4" />
              Nuevo viaje
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <span className="loading loading-spinner loading-lg text-primary" />
            </div>
          ) : trips.length === 0 ? (
            <div className="card bg-base-100 text-xl shadow-sm p-8 text-center space-y-4">
              <p className="text-base-content/70">
                Todavía no participas en ningún viaje. ¡Crea el primero para empezar a dividir gastos!
              </p>
              <div>
                <button
                  onClick={openCreateModal}
                  className="btn btn-primary text-lg gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Crear mi primer viaje
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {trips.map((trip) => {
                const dateLabel = formatDateRange(trip.startDate, trip.endDate);
                const ownerId = trip.owner?._id || trip.owner;
                const isOwner = ownerId === user?._id;
                const activeConfirm =
                  inlineConfirm?.tripId === trip._id ? inlineConfirm.type : null;
                const isDeleting = deletingId === trip._id;

                return (
                  <Link
                    key={trip._id}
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
                                onClick={(e) => toggleInlineConfirm(e, trip._id, 'edit')}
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
                                onClick={(e) => toggleInlineConfirm(e, trip._id, 'delete')}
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

                      {/* Pie de tarjeta: datos viajes o confirmación inline */}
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
                              onClick={cancelInlineConfirm}
                              disabled={isDeleting}
                              className="btn btn-ghost btn-xs text-base-content"
                            >
                              No
                            </button>
                            {activeConfirm === 'edit' ? (
                              <button
                                type="button"
                                onClick={(e) => confirmEditTrip(e, trip)}
                                className="btn btn-warning btn-xs"
                              >
                                Sí, editar
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={(e) => confirmDeleteTrip(e, trip._id)}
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
              })}
            </div>
          )}
        </section>
      </main>

      <CreateTripModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onTripCreated={handleTripCreated}
        onTripUpdated={handleTripUpdated}
        tripToEdit={tripToEdit}
      />
    </div>
  );
};