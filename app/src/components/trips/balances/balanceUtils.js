// Formatea una fecha ISO en formato corto (DD/MM/YY)
export const formatShortDate = (isoDate) => {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = String(d.getFullYear()).slice(-2);
  return `${day}/${month}/${year}`;
};

// Formatea una fecha ISO en formato de hora 24h (HH:MM)
export const buildUserMap = (balanceData, expenses, settlements) => {
  const map = {};
  const register = (user) => {
    if (!user) return;
    const id = user._id || user;
    if (id && user.name) {
      map[id] = { _id: id, name: user.name };
    }
  };

  (balanceData?.memberBalances || []).forEach((item) => {
    const u = item.user || item;
    const id = u._id || item.userId;
    if (id) {
      map[id] = { _id: id, name: u.name || item.name || 'Miembro' };
    }
  });

  (expenses || []).forEach((exp) => {
    register(exp.paidBy);
    (exp.splits || []).forEach((s) => register(s.user));
  });

  (settlements || []).forEach((st) => {
    register(st.from);
    register(st.to);
  });

  return map;
};

// Construye la nota detallada: "17/12/26 Taxi 50.00 EUR, 14/12/26 Cena -10.00 EUR"
export const buildSettlementNotes = (entries, formatMoney) =>
  entries
    .filter((item) => item.type === 'expense' || item.type === 'adjustment')
    .map((item) => {
      if (item.type === 'adjustment') {
        return `${item.title} ${formatMoney(item.amount)}`;
      }
      const signedAmount =
        item.direction === 'i_owe'
          ? formatMoney(item.amount)
          : `-${formatMoney(item.amount)}`;
      return `${formatShortDate(item.date)} ${item.title} ${signedAmount}`;
    })
    .join(', ');

// Calcula solo las relaciones donde participa el usuario actual (privacidad)
// y deja en `items` únicamente los gastos pendientes de saldar
export const calculateMyBalances = (
  expenses = [],
  settlements = [],
  userMap = {},
  currentUserId
) => {
  const counterparts = {};

  const getEntry = (otherUserId) => {
    if (!counterparts[otherUserId]) {
      counterparts[otherUserId] = {
        otherUser: userMap[otherUserId] || { _id: otherUserId, name: 'Miembro' },
        // net > 0 => YO le debo a otherUser; net < 0 => otherUser ME debe a mí
        net: 0,
        items: [],
        settlementNotes: [],
      };
    }
    return counterparts[otherUserId];
  };

  // 1. Gastos compartidos donde yo soy deudor o pagador
  expenses.forEach((exp) => {
    if (exp.expenseType !== 'shared') return;
    const payerId = exp.paidBy?._id || exp.paidBy;
    if (!payerId) return;

    (exp.splits || []).forEach((split) => {
      const debtorId = split.user?._id || split.user;
      const amount = Number(split.amount || 0);
      if (!debtorId || debtorId === payerId || amount <= 0) return;

      if (debtorId === currentUserId) {
        const entry = getEntry(payerId);
        entry.net += amount;
        entry.items.push({
          id: `exp-${exp._id}-${debtorId}`,
          expenseId: exp._id,
          type: 'expense',
          direction: 'i_owe',
          title: exp.title,
          date: exp.date || exp.createdAt,
          amount,
        });
      } else if (payerId === currentUserId) {
        const entry = getEntry(debtorId);
        entry.net -= amount;
        entry.items.push({
          id: `exp-${exp._id}-${debtorId}`,
          expenseId: exp._id,
          type: 'expense',
          direction: 'owes_me',
          title: exp.title,
          date: exp.date || exp.createdAt,
          amount,
        });
      }
    });
  });

  // 2. Descontar liquidaciones (no se añaden al listado visual de Balances)
  settlements.forEach((st) => {
    const fromId = st.from?._id || st.from;
    const toId = st.to?._id || st.to;
    const amount = Number(st.amount || 0);
    if (!fromId || !toId || fromId === toId || amount <= 0) return;

    const noteText = (st.notes || st.note || '').toLowerCase();

    if (fromId === currentUserId) {
      const entry = getEntry(toId);
      entry.net -= amount;
      if (noteText) entry.settlementNotes.push(noteText);
    } else if (toId === currentUserId) {
      const entry = getEntry(fromId);
      entry.net += amount;
      if (noteText) entry.settlementNotes.push(noteText);
    }
  });

  const iOweList = [];
  const owesMeList = [];

  Object.values(counterparts).forEach((entry) => {
    const roundedNet = Number(entry.net.toFixed(2));
    if (Math.abs(roundedNet) <= 0.01) return;

    // Filtrar gastos que ya aparecen mencionados en las notas de alguna liquidación
    const allNotes = entry.settlementNotes.join(' | ');
    const pendingItems = entry.items.filter((item) => {
      if (!allNotes) return true;
      const dateStr = formatShortDate(item.date).toLowerCase();
      const titleStr = (item.title || '').toLowerCase().trim();
      if (!titleStr) return true;
      const signature = `${dateStr} ${titleStr}`;
      return !allNotes.includes(signature) && !allNotes.includes(titleStr);
    });

        const sortedItems = [...pendingItems].sort(
      (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
    );

    // Calcular cuánto suman los gastos visibles (desde mi perspectiva: + = yo debo, - = me deben)
    const itemsNet = sortedItems.reduce((sum, item) => {
      return sum + (item.direction === 'i_owe' ? item.amount : -item.amount);
    }, 0);

    const diff = Number((roundedNet - itemsNet).toFixed(2));

    // Si hay una diferencia (ej: pago parcial manual o liquidación revocada), añadir fila de ajuste
    if (Math.abs(diff) > 0.01) {
      sortedItems.push({
        id: `adj-${entry.otherUser._id}`,
        type: 'adjustment',
        direction: diff > 0 ? 'i_owe' : 'owes_me',
        title: 'Saldo pendiente (ajuste / pago revocado)',
        date: null,
        amount: Math.abs(diff),
      });
    }

    if (roundedNet > 0.01) {
      iOweList.push({
        otherUser: entry.otherUser,
        total: roundedNet,
        items: sortedItems,
      });
    } else {
      owesMeList.push({
        otherUser: entry.otherUser,
        total: Math.abs(roundedNet),
        items: sortedItems,
      });
    }

    if (roundedNet > 0.01) {
      iOweList.push({
        otherUser: entry.otherUser,
        total: roundedNet,
        items: sortedItems,
      });
    } else {
      owesMeList.push({
        otherUser: entry.otherUser,
        total: Math.abs(roundedNet),
        items: sortedItems,
      });
    }
  });

  iOweList.sort((a, b) => b.total - a.total);
  owesMeList.sort((a, b) => b.total - a.total);

  return { iOweList, owesMeList };
};