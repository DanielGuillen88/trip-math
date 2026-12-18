// Formatea una fecha ISO en formato corto (dd/mm/yy)
export const formatShortDate = (isoDate) => {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = String(d.getFullYear()).slice(-2);
  return `${day}/${month}/${year}`;
};

// Agrupa las liquidaciones donde participa el usuario actual por persona
export const groupMySettlements = (settlements = [], currentUserId) => {
  const paidByMe = {};
  const receivedByMe = {};

  settlements.forEach((st) => {
    const fromId = st.from?._id || st.from;
    const toId = st.to?._id || st.to;
    const amount = Number(st.amount || 0);

    if (fromId === currentUserId && toId) {
      if (!paidByMe[toId]) {
        paidByMe[toId] = {
          otherUser: { _id: toId, name: st.to?.name || 'Miembro' },
          total: 0,
          items: [],
        };
      }
      paidByMe[toId].total += amount;
      paidByMe[toId].items.push(st);
    } else if (toId === currentUserId && fromId) {
      if (!receivedByMe[fromId]) {
        receivedByMe[fromId] = {
          otherUser: { _id: fromId, name: st.from?.name || 'Miembro' },
          total: 0,
          items: [],
        };
      }
      receivedByMe[fromId].total += amount;
      receivedByMe[fromId].items.push(st);
    }
  });

  const sortGroups = (map) =>
    Object.values(map)
      .map((group) => ({
        ...group,
        total: Number(group.total.toFixed(2)),
        items: [...group.items].sort(
          (a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt)
        ),
      }))
      .sort((a, b) => b.total - a.total);

  return {
    paidGroups: sortGroups(paidByMe),
    receivedGroups: sortGroups(receivedByMe),
  };
};