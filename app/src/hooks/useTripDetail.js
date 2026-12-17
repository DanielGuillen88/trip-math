import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../services/api.js';

export const useTripDetail = (tripId, userId) => {
  const [trip, setTrip] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [balanceData, setBalanceData] = useState(null);
  const [settlements, setSettlements] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const loadTripData = useCallback(async () => {
    try {
      const [tripRes, expensesRes, balancesAndSettlementsRes] = await Promise.all([
        apiRequest(`/trips/${tripId}`),
        apiRequest(`/expenses/trip/${tripId}`),
        apiRequest(`/settlements/trip/${tripId}`),
      ]);

      setPageError('');
      setTrip(tripRes);
      setExpenses(expensesRes);
      setBalanceData(balancesAndSettlementsRes);
      setSettlements(balancesAndSettlementsRes?.settlementHistory || []);

      const tripOwnerId = tripRes.owner?._id || tripRes.owner;
      if (tripOwnerId === userId) {
        try {
          const invRes = await apiRequest(`/invitations/trip/${tripId}`);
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
  }, [tripId, userId]);

  useEffect(() => {
    let isMounted = true;

    const initTripDetail = async () => {
      try {
        const [tripRes, expensesRes, balancesAndSettlementsRes] = await Promise.all([
          apiRequest(`/trips/${tripId}`),
          apiRequest(`/expenses/trip/${tripId}`),
          apiRequest(`/settlements/trip/${tripId}`),
        ]);

        if (!isMounted) return;

        setPageError('');
        setTrip(tripRes);
        setExpenses(expensesRes);
        setBalanceData(balancesAndSettlementsRes);
        setSettlements(balancesAndSettlementsRes?.settlementHistory || []);

        const tripOwnerId = tripRes.owner?._id || tripRes.owner;
        if (tripOwnerId === userId) {
          try {
            const invRes = await apiRequest(`/invitations/trip/${tripId}`);
            if (isMounted) setInvitations(invRes);
          } catch {
            if (isMounted) setInvitations([]);
          }
        }
      } catch (err) {
        if (isMounted) setPageError(err.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    initTripDetail();

    return () => {
      isMounted = false;
    };
  }, [tripId, userId]);

  const ownerId = trip?.owner?._id || trip?.owner;
  const isOwner = Boolean(trip && ownerId === userId);
  const currency = trip?.currency || 'EUR';

  const formatMoney = useCallback(
    (amount) => `${Number(amount || 0).toFixed(2)} ${currency}`,
    [currency]
  );

  const formatDate = useCallback((isoDate) => {
    if (!isoDate) return '';
    return new Date(isoDate).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }, []);

  // Métricas de gasto individual frente a presupuesto por persona
  const myPersonalSpent = expenses
    .filter((exp) => {
      const paidById = exp.paidBy?._id || exp.paidBy;
      return exp.expenseType === 'personal' && paidById === userId;
    })
    .reduce((acc, exp) => acc + Number(exp.amount || 0), 0);

  const mySharedShare = expenses
    .filter((exp) => exp.expenseType === 'shared')
    .reduce((acc, exp) => {
      const mySplit = (exp.splits || []).find(
        (s) => (s.user?._id || s.user) === userId
      );
      return acc + Number(mySplit?.amount || 0);
    }, 0);

  const myTotalTripCost = Number((myPersonalSpent + mySharedShare).toFixed(2));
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
  const sharedPctOfTotal = myTotalTripCost > 0 ? 100 - personalPctOfTotal : 0;

  return {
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
    budgetStats: {
      myPersonalSpent,
      mySharedShare,
      myTotalTripCost,
      tripBudgetPerPerson,
      rawBudgetPercent,
      budgetBarPercent,
      isOverBudget,
      remainingBudget,
      availableBudgetPercent,
      personalPctOfTotal,
      sharedPctOfTotal,
    },
  };
};
