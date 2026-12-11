import { useEffect, useState } from 'react';
import { MapPin, Users, MailCheck, Check, X } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { Navbar } from '../components/layout/Navbar.jsx';

export const DashboardPage = () => {
  const [trips, setTrips] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);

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
    fetchData();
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

  return (
    <div className="min-h-screen bg-base-200">
      <Navbar />

      <main className="max-w-5xl mx-auto p-4 sm:p-8 space-y-8">
        {/* Invitaciones pendientes */}
        {invitations.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <MailCheck className="w-5 h-5 text-secondary" />
              Invitaciones pendientes ({invitations.length})
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {invitations.map((inv) => (
                <div key={inv._id} className="card bg-base-100 shadow-sm border border-secondary/30">
                  <div className="card-body p-4 flex-row items-center justify-between gap-4">
                    <div>
                      <h3 className="font-bold">{inv.trip?.title}</h3>
                      <p className="text-xs text-base-content/70">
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
            <h1 className="text-2xl font-bold">Mis Viajes</h1>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <span className="loading loading-spinner loading-lg text-primary" />
            </div>
          ) : trips.length === 0 ? (
            <div className="card bg-base-100 shadow-sm p-8 text-center">
              <p className="text-base-content/70">
                Todavía no participas en ningún viaje. ¡Crea el primero para empezar a dividir gastos!
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {trips.map((trip) => (
                <div key={trip._id} className="card bg-base-100 shadow-md hover:shadow-lg transition-shadow">
                  <div className="card-body">
                    <h2 className="card-title">{trip.title}</h2>
                    <p className="text-sm text-base-content/70 flex items-center gap-1">
                      <MapPin className="w-4 h-4 text-primary" />
                      {trip.destination}
                    </p>
                    <div className="flex items-center justify-between mt-4 pt-3 border-t border-base-200 text-sm">
                      <span className="flex items-center gap-1 text-base-content/70">
                        <Users className="w-4 h-4" />
                        {trip.members?.length || 1} miembros
                      </span>
                      <span className="font-semibold text-primary">
                        {trip.budget} {trip.currency}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};