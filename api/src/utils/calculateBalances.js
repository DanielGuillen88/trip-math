export const calculateTripBalances = ({ members, expenses, settlements }) => {
  // Inicializar mapa de balances en céntimos por usuario
  const balanceMap = new Map();

  members.forEach((m) => {
    const userObj = m.user;
    const id = userObj._id ? userObj._id.toString() : userObj.toString();
    balanceMap.set(id, {
      user: userObj._id ? userObj : { _id: id },
      paidCents: 0,
      shareCents: 0,
      netCents: 0,
    });
  });

  // 1. Sumar gastos compartidos ('shared')
  expenses.forEach((exp) => {
    if (exp.expenseType !== 'shared') return;

    const payerId = exp.paidBy._id ? exp.paidBy._id.toString() : exp.paidBy.toString();
    const amountCents = Math.round(exp.amount * 100);

    if (balanceMap.has(payerId)) {
      balanceMap.get(payerId).paidCents += amountCents;
      balanceMap.get(payerId).netCents += amountCents;
    }

    exp.splits.forEach((split) => {
      const debtorId = split.user._id ? split.user._id.toString() : split.user.toString();
      const splitCents = Math.round(split.amount * 100);

      if (balanceMap.has(debtorId)) {
        balanceMap.get(debtorId).shareCents += splitCents;
        balanceMap.get(debtorId).netCents -= splitCents;
      }
    });
  });

  // 2. Aplicar liquidaciones ya realizadas ('settlements')
  // Si A paga 20 € a B: el saldo neto de A sube (+20) y el de B baja (-20)
  settlements.forEach((stl) => {
    const fromId = stl.from._id ? stl.from._id.toString() : stl.from.toString();
    const toId = stl.to._id ? stl.to._id.toString() : stl.to.toString();
    const amountCents = Math.round(stl.amount * 100);

    if (balanceMap.has(fromId)) {
      balanceMap.get(fromId).netCents += amountCents;
    }
    if (balanceMap.has(toId)) {
      balanceMap.get(toId).netCents -= amountCents;
    }
  });

  // 3. Construir resumen por miembro y separar deudores (< 0) de acreedores (> 0)
  const memberBalances = [];
  const debtors = [];
  const creditors = [];

  balanceMap.forEach((entry) => {
    memberBalances.push({
      user: entry.user,
      totalPaid: entry.paidCents / 100,
      totalShare: entry.shareCents / 100,
      netBalance: entry.netCents / 100, // Positivo: le deben dinero | Negativo: debe dinero
    });

    if (entry.netCents < -1) {
      debtors.push({ user: entry.user, cents: -entry.netCents });
    } else if (entry.netCents > 1) {
      creditors.push({ user: entry.user, cents: entry.netCents });
    }
  });

  // 4. Simplificar transacciones (mayor deudor paga a mayor acreedor)
  const suggestedSettlements = [];

  while (debtors.length > 0 && creditors.length > 0) {
    debtors.sort((a, b) => b.cents - a.cents);
    creditors.sort((a, b) => b.cents - a.cents);

    const topDebtor = debtors[0];
    const topCreditor = creditors[0];
    const transferCents = Math.min(topDebtor.cents, topCreditor.cents);

    suggestedSettlements.push({
      from: topDebtor.user,
      to: topCreditor.user,
      amount: transferCents / 100,
    });

    topDebtor.cents -= transferCents;
    topCreditor.cents -= transferCents;

    if (topDebtor.cents <= 1) debtors.shift();
    if (topCreditor.cents <= 1) creditors.shift();
  }

  return {
    memberBalances,
    suggestedSettlements,
  };
};