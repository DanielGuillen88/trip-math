import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiRequest } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Navbar } from '../../components/layout/Navbar.jsx';
import { CreateTripModal } from '../../components/trips/index.js';
import { PendingInvitations, PendingBalances, TripCard } from '../dashboard'
import { buildUserMap, calculateMyBalances } from '../../components/trips/balances/balanceUtils.js';

export const DashboardPage = () => {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [pendingBalances, setPendingBalances] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tripToEdit, setTripToEdit] = useState(null);
  const [inlineConfirm, setInlineConfirm] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadPendingBalances = async (tripsList, currentUserId) => {
    if (!tripsList.length || !currentUserId) return [];

    const results = await Promise.all(
      tripsList.map(async (trip) => {
        try {
          const [expensesRes, balancesAndSettlementsRes] = await Promise.all([
            apiRequest(`/expenses/trip/${trip._id}`),
            apiRequest(`/settlements/trip/${trip._id}`),
          ]);

          const expenses = Array.isArray(expensesRes) ? expensesRes : [];
          const settlements = balancesAndSettlementsRes?.settlementHistory || [];

          const userMap = buildUserMap(null, expenses, settlements);
          const { iOweList } = calculateMyBalances(
            expenses,
            settlements,
            userMap,
            currentUserId
          );

          return iOweList.map((entry) => ({
            tripId: trip._id,
            tripTitle: trip.title,
            destination: trip.destination,
            currency: trip.currency,
            toUser: entry.otherUser,
            amount: entry.total,
          }));
        } catch (err) {
          console.error(`Error cargando saldos de ${trip.title}:`, err.message);
          return [];
        }
      })
    );

    return results.flat().sort((a, b) => b.amount - a.amount);
  };

  const fetchData = async () => {
    try {
      const [tripsData, invData] = await Promise.all([
        apiRequest('/trips'),
        apiRequest('/invitations/me'),
      ]);
      setTrips(tripsData);
      setInvitations(invData);

      const balances = await loadPendingBalances(tripsData, user?._id);
      setPendingBalances(balances);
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
        if (!isMounted) return;
        setTrips(tripsData);
        setInvitations(invData);

        const balances = await loadPendingBalances(tripsData, user?._id);
        if (isMounted) setPendingBalances(balances);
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
  }, [user?._id]);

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
      setPendingBalances((prev) => prev.filter((b) => b.tripId !== tripId));
      setInlineConfirm(null);
    } catch (error) {
      alert(error.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-base-200">
      <Navbar />

      <main className="max-w-5xl mx-auto p-4 sm:p-8 space-y-8">
        <PendingInvitations
          invitations={invitations}
          onRespond={handleRespondInvitation}
        />

        <PendingBalances pendingBalances={pendingBalances} />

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
                const ownerId = trip.owner?._id || trip.owner;
                return (
                  <TripCard
                    key={trip._id}
                    trip={trip}
                    isOwner={ownerId === user?._id}
                    activeConfirm={
                      inlineConfirm?.tripId === trip._id
                        ? inlineConfirm.type
                        : null
                    }
                    isDeleting={deletingId === trip._id}
                    onToggleConfirm={toggleInlineConfirm}
                    onCancelConfirm={cancelInlineConfirm}
                    onConfirmEdit={confirmEditTrip}
                    onConfirmDelete={confirmDeleteTrip}
                  />
                );
              })}
            </div>
          )}
        </section>
      </main>

      <CreateTripModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setTripToEdit(null);
        }}
        onTripCreated={(newTrip) => setTrips((prev) => [newTrip, ...prev])}
        onTripUpdated={(updatedTrip) =>
          setTrips((prev) =>
            prev.map((t) => (t._id === updatedTrip._id ? updatedTrip : t))
          )
        }
        tripToEdit={tripToEdit}
      />
    </div>
  );
};