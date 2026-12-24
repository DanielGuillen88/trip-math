import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Receipt, Scale, Handshake, Users, AlertCircle, Pencil, PieChart } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useTripDetail } from '../hooks/useTripDetail.js';
import { Navbar } from '../components/layout/Navbar.jsx';
import { CreateTripModal, TripHeaderCard, TripExpensesTab, TripBalancesTab, TripSettlementsTab, TripMembersTab, TripSummaryTab, AddExpenseModal} from '../components/trips';

export const TripDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const {
    trip,
    expenses,
    balanceData,
    settlements,
    invitations,
    loading,
    pageError,
    loadTripData,
    ownerId,
    isOwner,
    currency,
    formatMoney,
    formatDate,
    budgetStats,
  } = useTripDetail(id, user?._id);

  const [activeTab, setActiveTab] = useState('expenses');
  const [isEditTripOpen, setIsEditTripOpen] = useState(false);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState(null);

  // Estado compartido entre Balances -> Liquidaciones para "Saldar" rápido
  const [showSettlementForm, setShowSettlementForm] = useState(false);
  const [settlementForm, setSettlementForm] = useState({
    from: '',
    to: '',
    amount: '',
    paymentMethod: 'bizum',
    notes: '',
    expenseIds: [],
  });

  const handleDeleteExpense = async (expenseId) => {
    try {
      await apiRequest(`/expenses/${expenseId}`, { method: 'DELETE' });
      await loadTripData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleQuickSettle = (debt) => {
    setSettlementForm({
      from: debt.from?._id || debt.from,
      to: debt.to?._id || debt.to,
      amount: Number(debt.amount).toFixed(2),
      paymentMethod: 'bizum',
      notes: debt.notes || 'Liquidación de saldo',
      expenseIds: Array.isArray(debt.expenseIds) ? debt.expenseIds : [],
    });
    setShowSettlementForm(true);
    setActiveTab('settlements');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-base-200">
        <Navbar />
        <div className="flex justify-center items-center py-24">
          <span className="loading loading-spinner loading-lg text-primary" />
        </div>
      </div>
    );
  }

  if (pageError || !trip) {
    return (
      <div className="min-h-screen bg-base-200">
        <Navbar />
        <main className="max-w-3xl mx-auto p-6">
          <div className="card bg-base-100 shadow-md p-8 text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-error mx-auto" />
            <h2 className="text-xl font-bold">No se pudo cargar el viaje</h2>
            <p className="text-base-content/70">{pageError || 'Viaje no encontrado.'}</p>
            <div>
              <button onClick={() => navigate('/')} className="btn btn-primary btn-sm">
                Volver a Mis Viajes
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const membersList = trip.members || [];

  const mySettlements = settlements.filter((st) => {
    const fromId = st.from?._id || st.from;
    const toId = st.to?._id || st.to;
    return fromId === user?._id || toId === user?._id;
  });

  const myExpenses = expenses.filter((exp) => {
    const paidById = exp.paidBy?._id || exp.paidBy;
    if (exp.expenseType === 'personal') {
      return paidById === user?._id;
    }
    if (paidById === user?._id) return true;
    return (exp.splits || []).some((s) => (s.user?._id || s.user) === user?._id);
  });

  const handleRemoveMember = async (memberId) => {
    await apiRequest(`/trips/${trip._id}/members/${memberId}`, {
      method: 'DELETE',
    });
    await loadTripData();
  };

  const handleCancelInvitation = async (invitationId) => {
    await apiRequest(`/invitations/${invitationId}`, {
      method: 'DELETE',
    });
    await loadTripData();
  };

  const handleLeaveTrip = async () => {
    await apiRequest(`/trips/${trip._id}/leave`, {
      method: 'DELETE',
    });
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-base-200">
      <Navbar />

      <main className="max-w-5xl mx-auto p-4 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-2">
          <Link to="/" className="btn btn-ghost btn-sm gap-1.5 -ml-2">
            <ArrowLeft className="w-4 h-4" />
            Mis Viajes
          </Link>

          {isOwner && (
            <button
              type="button"
              onClick={() => setIsEditTripOpen(true)}
              className="btn btn-ghost btn-sm gap-1.5 text-warning hover:bg-warning/10"
            >
              <Pencil className="w-3.5 h-3.5" />
              Editar viaje
            </button>
          )}
        </div>

        <TripHeaderCard
          trip={trip}
          membersCount={membersList.length}
          formatDate={formatDate}
          formatMoney={formatMoney}
          budgetStats={budgetStats}
          onAddExpense={() => {
            setExpenseToEdit(null);
            setIsAddExpenseOpen(true);
          }}
        />

        {/* Navegación por pestañas */}
        <div
          role="tablist"
          className="tabs tabs-boxed bg-base-100 p-1.5 shadow-sm overflow-x-auto justify-start sm:justify-center"
        >
          <button
            role="tab"
            type="button"
            onClick={() => setActiveTab('expenses')}
            className={`tab gap-2 text-lg whitespace-nowrap ${activeTab === 'expenses' ? 'tab-active' : ''}`}
          >
            <Receipt className="w-6 h-6" />
            Gastos ({myExpenses.length})
          </button>
          <button
            role="tab"
            type="button"
            onClick={() => setActiveTab('summary')}
            className={`tab gap-2 text-lg whitespace-nowrap ${activeTab === 'summary' ? 'tab-active' : ''}`}
          >
            <PieChart className="w-6 h-6" />
            Resumen
          </button>
          <button
            role="tab"
            type="button"
            onClick={() => setActiveTab('balances')}
            className={`tab gap-2 text-lg whitespace-nowrap ${activeTab === 'balances' ? 'tab-active' : ''}`}
          >
            <Scale className="w-6 h-6" />
            Balances
          </button>
          <button
            role="tab"
            type="button"
            onClick={() => setActiveTab('settlements')}
            className={`tab gap-2 text-lg whitespace-nowrap ${activeTab === 'settlements' ? 'tab-active' : ''}`}
          >
            <Handshake className="w-6 h-6" />
            Liquidaciones ({mySettlements.length})
          </button>
          <button
            role="tab"
            type="button"
            onClick={() => setActiveTab('members')}
            className={`tab gap-2 text-lg whitespace-nowrap ${activeTab === 'members' ? 'tab-active' : ''}`}
          >
            <Users className="w-6 h-6" />
            Miembros ({membersList.length})
          </button>
        </div>

        {activeTab === 'expenses' && (
          <TripExpensesTab
            expenses={expenses}
            currentUserId={user?._id}
            isOwner={isOwner}
            formatMoney={formatMoney}
            // formatDate={formatDate}
            onEditExpense={(expense) => {
              setExpenseToEdit(expense);
              setIsAddExpenseOpen(true);
            }}
            onDeleteExpense={handleDeleteExpense}
          />
        )}

        {activeTab === 'summary' && (
          <TripSummaryTab
            expenses={expenses}
            currentUserId={user?._id}
            formatMoney={formatMoney}
          />
        )}

        {activeTab === 'balances' && (
          <TripBalancesTab
            balanceData={balanceData}
            expenses={expenses}
            settlements={settlements}
            currentUserId={user?._id}
            formatMoney={formatMoney}
            onQuickSettle={handleQuickSettle}
          />
        )}


        {activeTab === 'settlements' && (
          <TripSettlementsTab
            tripId={id}
            settlements={settlements}
            membersList={membersList}
            currency={currency}
            currentUserId={user?._id}
            isOwner={isOwner}
            formatMoney={formatMoney}
            formatDate={formatDate}
            showForm={showSettlementForm}
            setShowForm={setShowSettlementForm}
            formState={settlementForm}
            setFormState={setSettlementForm}
            onSettlementChanged={loadTripData}
          />
        )}

        {activeTab === 'members' && (
          <TripMembersTab
            tripId={trip._id}
            membersList={membersList}
            ownerId={ownerId}
            isOwner={isOwner}
            currentUserId={user?._id}
            invitations={invitations}
            memberBalances={balanceData?.memberBalances || []}
            formatMoney={formatMoney}
            onInviteSent={loadTripData}
            onRemoveMember={handleRemoveMember}
            onLeaveTrip={handleLeaveTrip}
            onCancelInvitation={handleCancelInvitation}
          />
        )}
      </main>

      <CreateTripModal
        isOpen={isEditTripOpen}
        onClose={() => setIsEditTripOpen(false)}
        tripToEdit={trip}
        onTripUpdated={loadTripData}
      />

      <AddExpenseModal
        isOpen={isAddExpenseOpen}
        onClose={() => {
          setIsAddExpenseOpen(false);
          setExpenseToEdit(null);
        }}
        tripId={id}
        members={membersList}
        currency={currency}
        expenseToEdit={expenseToEdit}
        onExpenseSaved={async () => {
          setActiveTab('expenses');
          await loadTripData();
        }}
      />
    </div>
  );
};