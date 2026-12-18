import { getTodayLocal } from '@trip-math/com';

// Normaliza texto para comparaciones (minúsculas, sin acentos)
export const normalizeText = (text = '') =>
  text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

// Obtiene clave YYYY-MM-DD en hora local para agrupar por día
export const getDateKey = (dateInput) => {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Etiqueta legible para la cabecera de cada acordeón
export const formatDayHeading = (dateKey) => {
  const todayKey = getTodayLocal();
  const [year, month, day] = dateKey.split('-');
  const shortDate = `${day}/${month}/${year.slice(-2)}`;

  if (dateKey === todayKey) {
    return `Hoy · ${shortDate}`;
  }

  const d = new Date(Number(year), Number(month) - 1, Number(day));
  const weekday = d.toLocaleDateString('es-ES', { weekday: 'long' });
  const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return `${capitalized} · ${shortDate}`;
};

// Solo hora en formato 24h (HH:mm)
export const formatTime24 = (createdAtValue, fallbackDate) => {
  const timeSource = new Date(createdAtValue || fallbackDate);
  if (Number.isNaN(timeSource.getTime())) return '';
  const hours = String(timeSource.getHours()).padStart(2, '0');
  const minutes = String(timeSource.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

// Comprueba si el usuario actual forma parte de un gasto compartido (o lo pagó)
export const isInvolvedInSharedExpense = (expense, currentUserId) => {
  const paidById = expense.paidBy?._id || expense.paidBy;
  if (paidById === currentUserId) return true;

  return (expense.splits || []).some(
    (s) => (s.user?._id || s.user) === currentUserId
  );
};

// Calcula la parte exacta que le corresponde al usuario actual en un gasto
export const getMyShareAmount = (expense, currentUserId) => {
  if (expense.expenseType === 'personal') {
    const paidById = expense.paidBy?._id || expense.paidBy;
    return paidById === currentUserId ? Number(expense.amount || 0) : 0;
  }

  const mySplit = (expense.splits || []).find(
    (s) => (s.user?._id || s.user) === currentUserId
  );
  return Number(mySplit?.amount || 0);
};

// Agrupa los gastos filtrados por día (ordenados del más reciente al más antiguo)
export const groupExpensesByDay = (expenses = [], currentUserId) => {
  const groupedMap = expenses.reduce((acc, exp) => {
    const key = getDateKey(exp.date || exp.createdAt) || 'sin-fecha';
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(exp);
    return acc;
  }, {});

  return Object.entries(groupedMap)
    .sort(([keyA], [keyB]) => keyB.localeCompare(keyA))
    .map(([dateKey, items]) => {
      const dayMyTotal = items.reduce(
        (sum, item) => sum + getMyShareAmount(item, currentUserId),
        0
      );
      const sortedItems = [...items].sort(
        (a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date)
      );
      return { dateKey, items: sortedItems, dayMyTotal };
    });
};
