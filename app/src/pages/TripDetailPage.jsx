import { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Wallet,
  Receipt,
  Scale,
  Handshake,
  Users,
  Plus,
  Trash2,
  UserPlus,
  Phone,
  ArrowRight,
  Lock,
  Globe,
  AlertCircle,
  CheckCircle2,
  Pencil,
  Search,
  X,
} from 'lucide-react';
import { isValidPhone, EXPENSE_CATEGORIES, ERROR_MESSAGES } from '@trip-math/com';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Navbar } from '../components/layout/Navbar.jsx';
import { CreateTripModal } from '../components/trips/CreateTripModal.jsx';
import { AddExpenseModal } from '../components/expenses/AddExpenseModal.jsx';

export const TripDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [trip, setTrip] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [balanceData, setBalanceData] = useState(null);
  const [settlements, setSettlements] = useState([]);
  const [invitations, setInvitations] = useState([]);

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [activeTab, setActiveTab] = useState('expenses'); // 'expenses' | 'balances' | 'settlements' | 'members'
  const [expenseFilter, setExpenseFilter] = useState('all'); // 'all' | 'shared' | 'personal'
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');


  // Modales de edición de viaje y creación/edición de gastos
  const [isEditTripOpen, setIsEditTripOpen] = useState(false);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState(null);
  const [inlineEditExpenseId, setInlineEditExpenseId] = useState(null);

  // Confirmación inline para borrar gastos o liquidaciones: { type: 'expense' | 'settlement', itemId: string }
  const [inlineDelete, setInlineDelete] = useState(null);
  const [deletingItem, setDeletingItem] = useState(false);

  // Formulario de invitación por teléfono (solo owner)
  const [invitePhone, setInvitePhone] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [inviteSuccess, setInviteSuccess] = useState('');
  const [inviting, setInviting] = useState(false);

  // Formulario inline de nueva liquidación
  const [showSettlementForm, setShowSettlementForm] = useState(false);
  const [settlementForm, setSettlementForm] = useState({
    from: '',
    to: '',
    amount: '',
    note: '',
  });
  const [settlementError, setSettlementError] = useState('');
  const [savingSettlement, setSavingSettlement] = useState(false);

  const userId = user?._id;

  const loadTripData = useCallback(async () => {
    try {
      const [tripRes, expensesRes, balancesAndSettlementsRes] = await Promise.all([
        apiRequest(`/trips/${id}`),
        apiRequest(`/expenses/trip/${id}`),
        apiRequest(`/settlements/trip/${id}`),
      ]);

      setPageError('');
      setTrip(tripRes);
      setExpenses(expensesRes);
      setBalanceData(balancesAndSettlementsRes);
      setSettlements(balancesAndSettlementsRes?.settlementHistory || []);

      const tripOwnerId = tripRes.owner?._id || tripRes.owner;
      if (tripOwnerId === userId) {
        try {
          const invRes = await apiRequest(`/invitations/trip/${id}`);
          setInvitations(invRes);
        } catch {
          setInvitations([]);
        }
      }
    } catch (err) {
      setPageError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id, userId]);

  useEffect(() => {
    const fetchInitial = async () => {
      await loadTripData();
    };
    fetchInitial();
  }, [loadTripData]);

  const ownerId = trip?.owner?._id || trip?.owner;
  const isOwner = Boolean(trip && ownerId === user?._id);
  const currency = trip?.currency || 'EUR';

  const formatMoney = (amount) =>
    `${Number(amount || 0).toFixed(2)} ${currency}`;

  const formatDate = (isoDate) => {
    if (!isoDate) return '';
    return new Date(isoDate).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const normalizeText = (text = '') =>
  text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  // Gastos filtrados por pestaña interna
  const filteredExpenses = expenses.filter((exp) => {
    if (expenseFilter === 'shared' && exp.expenseType !== 'shared') return false;
    if (expenseFilter === 'personal' && exp.expenseType !== 'personal') return false;
    if (categoryFilter !== 'all' && (exp.category || 'Otros') !== categoryFilter) {
      return false;
    }

    const query = normalizeText(searchQuery.trim());
    if (!query) return true;

    const titleMatch = normalizeText(exp.title).includes(query);
    const notesMatch = normalizeText(exp.notes).includes(query);
    const payerMatch = normalizeText(exp.paidBy?.name).includes(query);

    return titleMatch || notesMatch || payerMatch;
  });

  const hasActiveSearchOrCategory =
    searchQuery.trim() !== '' || categoryFilter !== 'all';

  // 1. Mis gastos personales en este viaje
  const myPersonalSpent = expenses
    .filter((exp) => {
      const paidById = exp.paidBy?._id || exp.paidBy;
      return exp.expenseType === 'personal' && paidById === user?._id;
    })
    .reduce((acc, exp) => acc + Number(exp.amount || 0), 0);

  // 2. Mi cuota correspondiente en los gastos compartidos (según splits)
  const mySharedShare = expenses
    .filter((exp) => exp.expenseType === 'shared')
    .reduce((acc, exp) => {
      const mySplit = (exp.splits || []).find(
        (s) => (s.user?._id || s.user) === user?._id
      );
      return acc + Number(mySplit?.amount || 0);
    }, 0);

  // 3. Mi gasto total real del viaje (Personales + Mi parte de compartidos)
  const myTotalTripCost = Number((myPersonalSpent + mySharedShare).toFixed(2));

  // 4. Porcentaje respecto al presupuesto por persona del viaje
  const tripBudgetPerPerson = Number(trip?.budget || 0);
  const rawBudgetPercent =
    tripBudgetPerPerson > 0
      ? Math.round((myTotalTripCost / tripBudgetPerPerson) * 100)
      : 0;
  const budgetBarPercent = Math.min(rawBudgetPercent, 100);
  const isOverBudget =
    tripBudgetPerPerson > 0 && myTotalTripCost > tripBudgetPerPerson;

  const remainingBudget = Math.max(
    0,
    Number((tripBudgetPerPerson - myTotalTripCost).toFixed(2))
  );
  const availableBudgetPercent = Math.max(0, 100 - rawBudgetPercent);

  const personalPctOfTotal =
    myTotalTripCost > 0 ? Math.round((myPersonalSpent / myTotalTripCost) * 100) : 0;
  const sharedPctOfTotal =
    myTotalTripCost > 0 ? 100 - personalPctOfTotal : 0;

  // Desglose por categoría según el filtro activo ('all' | 'shared' | 'personal')
  const categoryTotalsMap = filteredExpenses.reduce((acc, exp) => {
    const cat = exp.category || 'Otros';
    acc[cat] = (acc[cat] || 0) + Number(exp.amount || 0);
    return acc;
  }, {});

  const categoryBreakdown = Object.entries(categoryTotalsMap)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);

  const filteredTotalAmount = categoryBreakdown.reduce(
    (acc, item) => acc + item.total,
    0
  );

  // Eliminar gasto o liquidación con confirmación inline
  const handleConfirmDeleteItem = async () => {
    if (!inlineDelete) return;
    setDeletingItem(true);
    try {
      const endpoint =
        inlineDelete.type === 'expense'
          ? `/expenses/${inlineDelete.itemId}`
          : `/settlements/${inlineDelete.itemId}`;

      await apiRequest(endpoint, { method: 'DELETE' });
      setInlineDelete(null);
      await loadTripData();
    } catch (err) {
      alert(err.message);
    } finally {
      setDeletingItem(false);
    }
  };

  // Enviar invitación por teléfono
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
        body: { tripId: id, phone: invitePhone },
      });
      setInvitePhone('');
      setInviteSuccess('Invitación enviada correctamente.');
      await loadTripData();
    } catch (err) {
      setInviteError(err.message);
    } finally {
      setInviting(false);
    }
  };

  // Preparar liquidación rápida desde una deuda sugerida en Balances
  const handleQuickSettle = (debt) => {
    const fromId = debt.from?._id || debt.from;
    const toId = debt.to?._id || debt.to;
    setSettlementForm({
      from: fromId,
      to: toId,
      amount: Number(debt.amount).toFixed(2),
      note: 'Liquidación de saldo',
    });
    setSettlementError('');
    setShowSettlementForm(true);
    setActiveTab('settlements');
  };

  // Registrar nueva liquidación
  const handleCreateSettlement = async (e) => {
    e.preventDefault();
    setSettlementError('');

    const numericAmount = Number(settlementForm.amount);
    if (!settlementForm.from || !settlementForm.to) {
      setSettlementError('Selecciona quién paga y quién recibe.');
      return;
    }
    if (settlementForm.from === settlementForm.to) {
      setSettlementError('El pagador y el receptor no pueden ser la misma persona.');
      return;
    }
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setSettlementError('El importe debe ser mayor que 0.');
      return;
    }

    setSavingSettlement(true);
    try {
      await apiRequest('/settlements', {
        method: 'POST',
        body: {
          trip: id,
          from: settlementForm.from,
          to: settlementForm.to,
          amount: numericAmount,
          note: settlementForm.note.trim(),
        },
      });
      setShowSettlementForm(false);
      setSettlementForm({ from: '', to: '', amount: '', note: '' });
      await loadTripData();
    } catch (err) {
      setSettlementError(err.message);
    } finally {
      setSavingSettlement(false);
    }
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

  return (
    <div className="min-h-screen bg-base-200">
      <Navbar />

      <main className="max-w-5xl mx-auto p-4 sm:p-8 space-y-6">
        {/* Navegación superior */}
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

        {/* Cabecera resumen del viaje */}
        <section className="card bg-base-100 shadow-md">
          <div className="card-body p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1">
                <h1 className="text-2xl sm:text-3xl font-bold">{trip.title}</h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-base-content/70">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4 text-primary" />
                    {trip.destination}
                  </span>
                  {(trip.startDate || trip.endDate) && (
                    <span className="flex items-center gap-1">
                      <Calendar className="w-4 h-4 text-primary" />
                      {formatDate(trip.startDate)} – {formatDate(trip.endDate)}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Users className="w-4 h-4 text-primary" />
                    {membersList.length} {membersList.length === 1 ? 'miembro' : 'miembros'}
                  </span>
                </div>
                {trip.description && (
                  <p className="text-sm text-base-content/70 pt-1">{trip.description}</p>
                )}
              </div>

              <div className="shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setExpenseToEdit(null);
                    setIsAddExpenseOpen(true);
                  }}
                  className="btn btn-primary btn-sm sm:btn-md gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Añadir gasto
                </button>
              </div>
            </div>

            {/* Cálculo de gasto individual frente al presupuesto fijado por persona */}
            {tripBudgetPerPerson > 0 && (
              <div className="pt-3 border-t border-base-200 space-y-2.5">
                <span className="flex items-center gap-1.5 font-medium text-base-content">
                  <Wallet className="w-4 h-4 text-primary shrink-0" />
                    Cálculo de mis gastos (personal y compartido) del presupuesto fijado:
                </span>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/70">
                    {/* Izquierda: Mis gastos / Gastos excedidos */}
                    <span className="flex items-center gap-1.5">
                      <span
                        className={`inline-block w-2.5 h-2.5 rounded-full ${
                          isOverBudget
                            ? 'bg-error'
                            : budgetBarPercent >= 80
                            ? 'bg-warning'
                            : 'bg-success'
                        }`}
                      />
                      {isOverBudget ? 'Gastos excedidos:' : 'Mis gastos:'}{' '}
                      <strong className={isOverBudget ? 'text-error' : ''}>
                        {formatMoney(myTotalTripCost)}
                      </strong>{' '}
                      ({rawBudgetPercent}%)
                    </span>

                    {/* Derecha: Disponible / Nada disponible */}
                    <span className="flex items-center gap-1.5">
                      <span
                        className={`inline-block w-2.5 h-2.5 rounded-full ${
                          isOverBudget ? 'bg-error' : 'bg-emerald-700'
                        }`}
                      />
                      {isOverBudget ? 'Nada disponible:' : 'Disponible:'}{' '}
                      <strong className={isOverBudget ? 'text-error' : ''}>
                        {formatMoney(remainingBudget)}
                      </strong>{' '}
                      ({availableBudgetPercent}%)
                    </span>
                  </div>

                  {/* Barra de progreso respecto al presupuesto fijado */}
                  <progress
                    className={`progress w-full h-2.5 ${
                      isOverBudget
                        ? 'progress-error'
                        : budgetBarPercent >= 80
                        ? 'progress-warning'
                        : 'progress-success'
                    }`}
                    value={myTotalTripCost}
                    max={tripBudgetPerPerson}
                  />
                </div>


                {/* Desglose % entre gasto personal y parte compartida */}
                <div className="space-y-1 pt-0.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/70">
                    <span className="flex items-center gap-1.5">
                      <span className="inline-block w-2.5 h-2.5 rounded-full bg-secondary" />
                      Gasto personal: <strong>{personalPctOfTotal}%</strong> ({formatMoney(myPersonalSpent)})
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="inline-block w-2.5 h-2.5 rounded-full bg-primary" />
                      Mi parte compartida: <strong>{sharedPctOfTotal}%</strong> ({formatMoney(mySharedShare)})
                    </span>
                  </div>

                  {/* Barra segmentada % Personal vs % Compartido */}
                  <div className="w-full h-2 rounded-full bg-base-200 overflow-hidden flex">
                    {myTotalTripCost > 0 && (
                      <>
                        <div
                          className="bg-secondary h-full transition-all"
                          style={{ width: `${personalPctOfTotal}%` }}
                          title={`Personal: ${personalPctOfTotal}%`}
                        />
                        <div
                          className="bg-primary h-full transition-all"
                          style={{ width: `${sharedPctOfTotal}%` }}
                          title={`Compartido: ${sharedPctOfTotal}%`}
                        />
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

          </div>
        </section>

        {/* Navegación por pestañas */}
        <div role="tablist" className="tabs tabs-boxed bg-base-100 p-1.5 shadow-sm overflow-x-auto justify-start sm:justify-center">          
          <button
            role="tab"
            type="button"
            onClick={() => setActiveTab('expenses')}
            className={`tab gap-2 whitespace-nowrap ${activeTab === 'expenses' ? 'tab-active' : ''}`}
          >
            <Receipt className="w-4 h-4" />
            Gastos ({expenses.length})
          </button>
          <button
            role="tab"
            type="button"
            onClick={() => setActiveTab('balances')}
            className={`tab gap-2 whitespace-nowrap ${activeTab === 'balances' ? 'tab-active' : ''}`}
          >
            <Scale className="w-4 h-4" />
            Balances
          </button>
          <button
            role="tab"
            type="button"
            onClick={() => setActiveTab('settlements')}
            className={`tab gap-2 whitespace-nowrap ${activeTab === 'settlements' ? 'tab-active' : ''}`}
          >
            <Handshake className="w-4 h-4" />
            Liquidaciones ({settlements.length})
          </button>
          <button
            role="tab"
            type="button"
            onClick={() => setActiveTab('members')}
            className={`tab gap-2 whitespace-nowrap ${activeTab === 'members' ? 'tab-active' : ''}`}
          >
            <Users className="w-4 h-4" />
            Miembros ({membersList.length})
          </button>
        </div>

        {/* PESTAÑA 1: GASTOS */}
        {activeTab === 'expenses' && (
          <section className="space-y-4">
            {/* Barra de filtros por tipo, categoría y buscador */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Filtro por tipo */}
              <div className="join shrink-0">
                <button
                  type="button"
                  onClick={() => setExpenseFilter('all')}
                  className={`btn btn-xs sm:btn-sm join-item ${
                    expenseFilter === 'all' ? 'btn-primary' : 'bg-base-100'
                  }`}
                >
                  Todos ({expenses.length})
                </button>
                <button
                  type="button"
                  onClick={() => setExpenseFilter('shared')}
                  className={`btn btn-xs sm:btn-sm join-item ${
                    expenseFilter === 'shared' ? 'btn-primary' : 'bg-base-100'
                  }`}
                >
                  Compartidos
                </button>
                <button
                  type="button"
                  onClick={() => setExpenseFilter('personal')}
                  className={`btn btn-xs sm:btn-sm join-item ${
                    expenseFilter === 'personal' ? 'btn-primary' : 'bg-base-100'
                  }`}
                >
                  Personales
                </button>
              </div>

              {/* Buscador por concepto/notas/pagador + Filtro por categoría */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 grow md:justify-end">
                <label className="input input-bordered input-xs sm:input-sm bg-base-100 flex items-center gap-2 w-full sm:max-w-xs">
                  <Search className="w-3.5 h-3.5 text-base-content/50 shrink-0" />
                  <input
                    type="text"
                    placeholder="Buscar concepto, nota o pagador..."
                    className="grow"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="btn btn-ghost btn-xs btn-circle h-5 w-5 min-h-0"
                      aria-label="Limpiar búsqueda"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </label>

                <select
                  aria-label="Filtrar por categoría"
                  className="select select-bordered select-xs sm:select-sm bg-base-100 w-full sm:w-44"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="all">Todas las categorías</option>
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {/* Resumen económico individual y desglose por categorías */}
            <div className="grid gap-4 bg-base-100 md:grid-cols-3">
              {/* Tarjeta de desglose visual por categorías */}
              <div className="card shadow-sm col-span-full">
                <div className="card-body p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-base-content/60">
                      Desglose por categoría (
                      {expenseFilter === 'shared'
                        ? 'Compartidos'
                        : expenseFilter === 'personal'
                        ? 'Personales'
                        : 'Todos'}
                      )
                    </h3>
                    {/* <span className="text-xs text-base-content/60">
                      {categoryBreakdown.length}{' '}
                      {categoryBreakdown.length === 1 ? 'categoría' : 'categorías'}
                    </span> */}
                  </div>

                  {categoryBreakdown.length === 0 ? (
                    <p className="text-xs text-base-content/60 py-3">
                      Añade algún gasto para ver el reparto por categorías.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {categoryBreakdown.map(({ category, total }) => {
                        const pct =
                          filteredTotalAmount > 0
                            ? Math.round((total / filteredTotalAmount) * 100)
                            : 0;

                        return (
                          <div key={category} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium">{category}</span>
                              <span className="text-base-content/80">
                                <strong>{formatMoney(total)}</strong>{' '}
                                <span className="text-base-content/50">({pct}%)</span>
                              </span>
                            </div>
                            <progress
                              className="progress progress-primary w-full h-2"
                              value={total}
                              max={filteredTotalAmount || 1}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {filteredExpenses.length === 0 ? (
              <div className="card bg-base-100 shadow-sm p-8 text-center space-y-3">
                <p className="text-base-content/70">
                  {hasActiveSearchOrCategory
                    ? 'No hay gastos que coincidan con tu búsqueda o categoría seleccionada.'
                    : 'No hay gastos registrados en esta categoría todavía.'}
                </p>
                {hasActiveSearchOrCategory && (
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setCategoryFilter('all');
                      }}
                      className="btn btn-ghost btn-xs text-primary"
                    >
                      Limpiar filtros de búsqueda
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredExpenses.map((expense) => {
                  const paidById = expense.paidBy?._id || expense.paidBy;
                  const canModify = paidById === user?._id || isOwner;
                  const isConfirmingDelete =
                    inlineDelete?.type === 'expense' && inlineDelete?.itemId === expense._id;
                  const isConfirmingEdit = inlineEditExpenseId === expense._id;

                  return (
                    <div
                      key={expense._id}
                      className={`card bg-base-100 shadow-sm border transition-all ${
                        isConfirmingDelete
                          ? 'border-error/60'
                          : isConfirmingEdit
                          ? 'border-warning/60'
                          : 'border-transparent'
                      }`}
                    >
                      <div className="card-body p-4 flex-row items-center justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold truncate">{expense.title}</h3>
                            {expense.expenseType === 'personal' ? (
                              <span className="badge badge-ghost badge-sm gap-1">
                                <Lock className="w-3 h-3" /> Personal
                              </span>
                            ) : (
                              <span className="badge badge-primary badge-outline badge-sm gap-1">
                                <Globe className="w-3 h-3" /> Compartido
                              </span>
                            )}
                            {expense.category && (
                              <span className="badge badge-success badge-outline badge-xs">
                                {expense.category}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-base-content/70">
                            Pagado por <strong>{expense.paidBy?.name || 'Miembro'}</strong> ·{' '}
                            {formatDate(expense.date || expense.createdAt)}
                            {expense.notes ? ` · ${expense.notes}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-bold text-base sm:text-lg text-primary mr-1">
                            {formatMoney(expense.amount)}
                          </span>

                          {canModify && !isConfirmingDelete && !isConfirmingEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setInlineDelete(null);
                                  setInlineEditExpenseId(expense._id);
                                }}
                                className="btn btn-ghost btn-xs btn-square text-base-content/60 hover:text-warning"
                                title="Editar gasto"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setInlineEditExpenseId(null);
                                  setInlineDelete({ type: 'expense', itemId: expense._id });
                                }}
                                className="btn btn-ghost btn-xs btn-square text-base-content/60 hover:text-error"
                                title="Eliminar gasto"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Confirmación inline para editar */}
                      {isConfirmingEdit && (
                        <div className="px-4 py-2.5 bg-warning/10 border-t border-warning/20 flex items-center justify-between text-xs text-warning">
                          <span className="font-semibold">¿Editar este gasto?</span>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setInlineEditExpenseId(null)}
                              className="btn btn-ghost btn-xs text-base-content"
                            >
                              No
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setInlineEditExpenseId(null);
                                setExpenseToEdit(expense);
                                setIsAddExpenseOpen(true);
                              }}
                              className="btn btn-warning btn-xs"
                            >
                              Sí, editar
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Confirmación inline para eliminar */}
                      {isConfirmingDelete && (
                        <div className="px-4 py-2.5 bg-error/10 border-t border-error/20 flex items-center justify-between text-xs text-error">
                          <span className="font-semibold">¿Eliminar este gasto?</span>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setInlineDelete(null)}
                              disabled={deletingItem}
                              className="btn btn-ghost btn-xs text-base-content"
                            >
                              No
                            </button>
                            <button
                              type="button"
                              onClick={handleConfirmDeleteItem}
                              disabled={deletingItem}
                              className="btn btn-error btn-xs"
                            >
                              {deletingItem ? (
                                <span className="loading loading-spinner loading-xs" />
                              ) : (
                                'Sí, eliminar'
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* PESTAÑA 2: BALANCES */}
        {activeTab === 'balances' && (
          <section className="grid gap-6 md:grid-cols-2">
            {/* Estado neto de cada miembro */}
            <div className="card bg-base-100 shadow-sm">
              <div className="card-body p-5 space-y-3">
                <h2 className="font-bold text-lg">Saldo por miembro</h2>
                {!balanceData?.memberBalances?.length ? (
                  <p className="text-sm text-base-content/70">Sin datos de balance aún.</p>
                ) : (
                  <div className="divide-y divide-base-200">
                    {balanceData.memberBalances.map((item) => {
                      const net = Number(item.netBalance ?? item.balance ?? 0);
                      const memberName = item.user?.name || item.name || 'Miembro';
                      const memberId = item.user?._id || item.userId || memberName;

                      return (
                        <div key={memberId} className="py-3 flex items-center justify-between">
                          <span className="font-medium">{memberName}</span>
                          <span
                            className={`font-bold ${
                              net > 0.01
                                ? 'text-success'
                                : net < -0.01
                                ? 'text-error'
                                : 'text-base-content/60'
                            }`}
                          >
                            {net > 0.01 ? `+${formatMoney(net)}` : formatMoney(net)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Deudas simplificadas */}
            <div className="card bg-base-100 shadow-sm">
              <div className="card-body p-5 space-y-3">
                <h2 className="font-bold text-lg">Cómo saldar cuentas</h2>
                {!balanceData?.suggestedSettlements?.length ? (
                  <div className="p-4 rounded-xl bg-success/10 text-success text-sm font-medium">
                    ¡Todas las cuentas están al día! Nadie debe nada.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {balanceData.suggestedSettlements.map((debt, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-base-200/70 flex items-center justify-between gap-3"
                      >
                        <div className="text-sm flex items-center gap-1.5 flex-wrap">
                          <strong className="text-error">{debt.from?.name || 'Deudor'}</strong>
                          <ArrowRight className="w-3.5 h-3.5 text-base-content/50" />
                          <strong className="text-success">{debt.to?.name || 'Acreedor'}</strong>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-bold text-sm">{formatMoney(debt.amount)}</span>
                          <button
                            type="button"
                            onClick={() => handleQuickSettle(debt)}
                            className="btn btn-primary btn-xs"
                          >
                            Saldar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* PESTAÑA 3: LIQUIDACIONES */}
        {activeTab === 'settlements' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Historial de liquidaciones</h2>
              <button
                type="button"
                onClick={() => {
                  setSettlementError('');
                  setShowSettlementForm((prev) => !prev);
                }}
                className="btn btn-primary btn-sm gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Registrar pago
              </button>
            </div>

            {showSettlementForm && (
              <form
                onSubmit={handleCreateSettlement}
                className="card bg-base-100 shadow-sm border border-primary/30 p-4 space-y-3"
              >
                <h3 className="font-bold text-sm">Nuevo pago entre miembros</h3>

                {settlementError && (
                  <div className="alert alert-error text-xs py-2">
                    <AlertCircle className="w-4 h-4" />
                    <span>{settlementError}</span>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-3">
                  <select
                    className="select select-bordered select-sm w-full"
                    value={settlementForm.from}
                    onChange={(e) =>
                      setSettlementForm((prev) => ({ ...prev, from: e.target.value }))
                    }
                  >
                    <option value="">Quién paga...</option>
                    {membersList.map((m) => {
                      const u = m.user || m;
                      return (
                        <option key={u._id} value={u._id}>
                          {u.name}
                        </option>
                      );
                    })}
                  </select>

                  <select
                    className="select select-bordered select-sm w-full"
                    value={settlementForm.to}
                    onChange={(e) =>
                      setSettlementForm((prev) => ({ ...prev, to: e.target.value }))
                    }
                  >
                    <option value="">Quién recibe...</option>
                    {membersList.map((m) => {
                      const u = m.user || m;
                      return (
                        <option key={u._id} value={u._id}>
                          {u.name}
                        </option>
                      );
                    })}
                  </select>

                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder={`Importe (${currency})`}
                    className="input input-bordered input-sm w-full"
                    value={settlementForm.amount}
                    onChange={(e) =>
                      setSettlementForm((prev) => ({ ...prev, amount: e.target.value }))
                    }
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2 justify-between">
                  <input
                    type="text"
                    placeholder="Nota opcional (ej. Bizum cena)"
                    className="input input-bordered input-sm grow"
                    value={settlementForm.note}
                    onChange={(e) =>
                      setSettlementForm((prev) => ({ ...prev, note: e.target.value }))
                    }
                  />
                  <div className="flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setShowSettlementForm(false)}
                      className="btn btn-ghost btn-sm"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={savingSettlement}
                      className="btn btn-primary btn-sm"
                    >
                      {savingSettlement ? (
                        <span className="loading loading-spinner loading-xs" />
                      ) : (
                        'Guardar pago'
                      )}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {settlements.length === 0 ? (
              <div className="card bg-base-100 shadow-sm p-8 text-center text-base-content/70">
                No se ha registrado ninguna liquidación en este viaje.
              </div>
            ) : (
              <div className="space-y-2.5">
                {settlements.map((settlement) => {
                  const fromId = settlement.from?._id || settlement.from;
                  const toId = settlement.to?._id || settlement.to;
                  const canDelete =
                    isOwner || fromId === user?._id || toId === user?._id;
                  const isConfirming =
                    inlineDelete?.type === 'settlement' &&
                    inlineDelete?.itemId === settlement._id;

                  return (
                    <div
                      key={settlement._id}
                      className={`card bg-base-100 shadow-sm border transition-all ${
                        isConfirming ? 'border-error/60' : 'border-transparent'
                      }`}
                    >
                      <div className="card-body p-4 flex-row items-center justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 text-sm flex-wrap">
                            <strong>{settlement.from?.name || 'Miembro'}</strong>
                            <ArrowRight className="w-3.5 h-3.5 text-primary" />
                            <strong>{settlement.to?.name || 'Miembro'}</strong>
                          </div>
                          <p className="text-xs text-base-content/70">
                            {formatDate(settlement.date || settlement.createdAt)}
                            {settlement.note ? ` · ${settlement.note}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-bold text-success">
                            {formatMoney(settlement.amount)}
                          </span>

                          {canDelete && !isConfirming && (
                            <button
                              type="button"
                              onClick={() =>
                                setInlineDelete({
                                  type: 'settlement',
                                  itemId: settlement._id,
                                })
                              }
                              className="btn btn-ghost btn-xs btn-square text-base-content/60 hover:text-error"
                              title="Eliminar liquidación"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {isConfirming && (
                        <div className="px-4 py-2.5 bg-error/10 border-t border-error/20 flex items-center justify-between text-xs text-error">
                          <span className="font-semibold">
                            ¿Eliminar esta liquidación?
                          </span>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setInlineDelete(null)}
                              disabled={deletingItem}
                              className="btn btn-ghost btn-xs text-base-content"
                            >
                              No
                            </button>
                            <button
                              type="button"
                              onClick={handleConfirmDeleteItem}
                              disabled={deletingItem}
                              className="btn btn-error btn-xs"
                            >
                              {deletingItem ? (
                                <span className="loading loading-spinner loading-xs" />
                              ) : (
                                'Sí, eliminar'
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* PESTAÑA 4: MIEMBROS */}
        {activeTab === 'members' && (
          <section className="space-y-6">
            {isOwner && (
              <form
                onSubmit={handleSendInvite}
                className="card bg-base-100 shadow-sm p-5 space-y-3"
              >
                <h2 className="font-bold text-base flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-primary" />
                  Invitar compañero por teléfono
                </h2>

                {inviteError && (
                  <div className="alert alert-error text-xs py-2">
                    <AlertCircle className="w-4 h-4" />
                    <span>{inviteError}</span>
                  </div>
                )}

                {inviteSuccess && (
                  <div className="alert alert-success text-xs py-2">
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
                    className="btn btn-primary btn-sm"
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
                <h2 className="font-bold text-base">Participantes activos</h2>
                <div className="divide-y divide-base-200">
                  {membersList.map((member) => {
                    const u = member.user || member;
                    const isTripOwner = u._id === ownerId;
                    return (
                      <div
                        key={u._id}
                        className="py-3 flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="font-medium">
                            {u.name} {u._id === user?._id ? '(Tú)' : ''}
                          </p>
                          {u.phone && (
                            <p className="text-xs text-base-content/60">{u.phone}</p>
                          )}
                        </div>
                        {isTripOwner && (
                          <span className="badge badge-primary badge-sm">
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
                  <h2 className="font-bold text-base">Invitaciones enviadas</h2>
                  <div className="divide-y divide-base-200">
                    {invitations.map((inv) => (
                      <div
                        key={inv._id}
                        className="py-2.5 flex items-center justify-between text-sm"
                      >
                        <span>
                          {inv.invitedUser?.name || inv.phone || 'Invitado'}
                        </span>
                        <span
                          className={`badge badge-sm ${
                            inv.status === 'accepted'
                              ? 'badge-success'
                              : inv.status === 'rejected'
                              ? 'badge-error'
                              : 'badge-warning'
                          }`}
                        >
                          {inv.status === 'accepted'
                            ? 'Aceptada'
                            : inv.status === 'rejected'
                            ? 'Rechazada'
                            : 'Pendiente'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Modal edición de viaje */}
      <CreateTripModal
        isOpen={isEditTripOpen}
        onClose={() => setIsEditTripOpen(false)}
        tripToEdit={trip}
        onTripSaved={async () => {
          await loadTripData();
        }}
      />

      {/* Modal creación / edición de gasto */}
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