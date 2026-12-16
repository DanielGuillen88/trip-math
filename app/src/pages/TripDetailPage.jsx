import { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Calendar, Wallet, Receipt, Scale, Handshake, Users, Plus, Trash2, UserPlus, Phone, ArrowRight, Lock, Globe, AlertCircle, CheckCircle2, Pencil } from 'lucide-react';
import { isValidPhone, ERROR_MESSAGES } from '@trip-math/com';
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

  // Edición del viaje desde el detalle
  const [isEditTripOpen, setIsEditTripOpen] = useState(false);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);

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

    const ownerId = tripRes.owner?._id || tripRes.owner;
    if (ownerId === userId) {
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

  // Gastos filtrados por pestaña interna
  const filteredExpenses = expenses.filter((exp) => {
    if (expenseFilter === 'shared') return exp.expenseType === 'shared';
    if (expenseFilter === 'personal') return exp.expenseType === 'personal';
    return true;
  });

  // Totales de gasto compartido para barra de presupuesto
  const totalSharedSpent =
    balanceData?.totalSharedSpent ??
    expenses
      .filter((exp) => exp.expenseType === 'shared')
      .reduce((acc, exp) => acc + Number(exp.amount || 0), 0);

  const budgetPercent = trip?.budget
    ? Math.min(Math.round((totalSharedSpent / trip.budget) * 100), 100)
    : 0;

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
              {/*Botón de añadir gasto en cabecera del viaje*/}
              <div className="shrink-0">
                <button
                  type="button"
                  onClick={() => setIsAddExpenseOpen(true)}
                  className="btn btn-primary btn-sm sm:btn-md gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Añadir gasto
                </button>
              </div>
            </div>

            {/* Barra de presupuesto compartido */}
            <div className="pt-3 border-t border-base-200 space-y-1.5">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="flex items-center gap-1.5 text-base-content/70">
                  <Wallet className="w-4 h-4 text-primary" />
                  Gasto compartido: <strong className="text-base-content">{formatMoney(totalSharedSpent)}</strong>
                </span>
                <span className="text-base-content/70">
                  Presupuesto: <strong className="text-primary">{formatMoney(trip.budget)}</strong> ({budgetPercent}%)
                </span>
              </div>
              <progress
                className={`progress w-full ${
                  totalSharedSpent > trip.budget ? 'progress-error' : 'progress-primary'
                }`}
                value={totalSharedSpent}
                max={trip.budget || 1}
              />
            </div>
          </div>
        </section>

        {/* Navegación por pestañas */}
        <div role="tablist" className="tabs tabs-boxed bg-base-100 p-1.5 shadow-sm overflow-x-auto">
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="join">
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
            </div>

            {filteredExpenses.length === 0 ? (
              <div className="card bg-base-100 shadow-sm p-8 text-center text-base-content/70">
                No hay gastos registrados en esta categoría todavía.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredExpenses.map((expense) => {
                  const paidById = expense.paidBy?._id || expense.paidBy;
                  const canDelete = paidById === user?._id || isOwner;
                  const isConfirming =
                    inlineDelete?.type === 'expense' && inlineDelete?.itemId === expense._id;

                  return (
                    <div
                      key={expense._id}
                      className={`card bg-base-100 shadow-sm border transition-all ${
                        isConfirming ? 'border-error/60' : 'border-transparent'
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
                              <span className="badge badge-neutral badge-outline badge-xs">
                                {expense.category}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-base-content/70">
                            Pagado por <strong>{expense.paidBy?.name || 'Miembro'}</strong> ·{' '}
                            {formatDate(expense.date || expense.createdAt)}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-bold text-base sm:text-lg text-primary">
                            {formatMoney(expense.amount)}
                          </span>

                          {canDelete && !isConfirming && (
                            <button
                              type="button"
                              onClick={() =>
                                setInlineDelete({ type: 'expense', itemId: expense._id })
                              }
                              className="btn btn-ghost btn-xs btn-square text-base-content/60 hover:text-error"
                              title="Eliminar gasto"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {isConfirming && (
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
                {settlements.map((item) => {
                  const isConfirming =
                    inlineDelete?.type === 'settlement' && inlineDelete?.itemId === item._id;

                  return (
                    <div
                      key={item._id}
                      className={`card bg-base-100 shadow-sm border ${
                        isConfirming ? 'border-error/60' : 'border-transparent'
                      }`}
                    >
                      <div className="card-body p-4 flex-row items-center justify-between gap-4">
                        <div>
                          <p className="text-sm flex items-center gap-1.5 flex-wrap">
                            <strong>{item.from?.name || 'Miembro'}</strong>
                            <span className="text-base-content/60">pagó a</span>
                            <strong>{item.to?.name || 'Miembro'}</strong>
                          </p>
                          <p className="text-xs text-base-content/60">
                            {formatDate(item.date || item.createdAt)}
                            {item.note ? ` · ${item.note}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-bold text-success">
                            {formatMoney(item.amount)}
                          </span>
                          {!isConfirming && (
                            <button
                              type="button"
                              onClick={() =>
                                setInlineDelete({ type: 'settlement', itemId: item._id })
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
                          <span className="font-semibold">¿Eliminar esta liquidación?</span>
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

        {/* PESTAÑA 4: MIEMBROS E INVITACIONES */}
        {activeTab === 'members' && (
          <section className="grid gap-6 md:grid-cols-2">
            {/* Lista de miembros */}
            <div className="card bg-base-100 shadow-sm">
              <div className="card-body p-5 space-y-3">
                <h2 className="font-bold text-lg">Participantes ({membersList.length})</h2>
                <div className="divide-y divide-base-200">
                  {membersList.map((m) => {
                    const memberUser = m.user || m;
                    const memberRole = m.role || (memberUser._id === ownerId ? 'owner' : 'member');

                    return (
                      <div key={memberUser._id} className="py-3 flex items-center justify-between">
                        <div>
                          <p className="font-medium">{memberUser.name}</p>
                          <p className="text-xs text-base-content/60">
                            {memberUser.phone || memberUser.email}
                          </p>
                        </div>
                        <span
                          className={`badge badge-sm ${
                            memberRole === 'owner' ? 'badge-primary' : 'badge-ghost'
                          }`}
                        >
                          {memberRole === 'owner' ? 'Organizador' : 'Miembro'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Invitar por teléfono (solo owner) */}
            {isOwner && (
              <div className="card bg-base-100 shadow-sm">
                <div className="card-body p-5 space-y-4">
                  <h2 className="font-bold text-lg flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-primary" />
                    Invitar al viaje
                  </h2>

                  {inviteError && (
                    <div className="alert alert-error text-xs py-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{inviteError}</span>
                    </div>
                  )}

                  {inviteSuccess && (
                    <div className="alert alert-success text-xs py-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{inviteSuccess}</span>
                    </div>
                  )}

                  <form onSubmit={handleSendInvite} className="flex gap-2">
                    <div className="input input-bordered input-sm flex items-center gap-2 grow">
                      <Phone className="w-3.5 h-3.5 text-base-content/50" />
                      <span className="text-xs font-semibold text-base-content/60 border-r border-base-300 pr-1.5">
                        +34
                      </span>
                      <input
                        type="tel"
                        placeholder="612 34 56 78"
                        className="grow"
                        value={invitePhone}
                        onChange={(e) => setInvitePhone(e.target.value)}
                        disabled={inviting}
                      />
                    </div>
                    <button type="submit" disabled={inviting} className="btn btn-primary btn-sm">
                      {inviting ? (
                        <span className="loading loading-spinner loading-xs" />
                      ) : (
                        'Invitar'
                      )}
                    </button>
                  </form>

                  {invitations.length > 0 && (
                    <div className="pt-2 border-t border-base-200 space-y-2">
                      <h3 className="text-xs font-semibold uppercase text-base-content/60">
                        Invitaciones enviadas
                      </h3>
                      {invitations.map((inv) => (
                        <div
                          key={inv._id}
                          className="flex items-center justify-between text-xs py-1.5"
                        >
                          <span>{inv.invitedUser?.name || inv.phone}</span>
                          <span
                            className={`badge badge-xs ${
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
                  )}
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      <CreateTripModal
        isOpen={isEditTripOpen}
        onClose={() => setIsEditTripOpen(false)}
        onTripUpdated={(updated) => setTrip(updated)}
        tripToEdit={trip}
      />
      {/* Al final de TripDetailPage, debajo de <CreateTripModal />: */}
      <AddExpenseModal
        isOpen={isAddExpenseOpen}
        onClose={() => setIsAddExpenseOpen(false)}
        tripId={id}
        members={membersList}
        currency={currency}
        onExpenseSaved={async () => {
          setActiveTab('expenses');
          await loadTripData();
        }}
      />
    </div>
  );
};