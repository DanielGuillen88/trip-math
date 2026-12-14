// Trae la fecha actual en formato local (YYYY-MM-DD)
export const getTodayLocal = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
};

// Convierte una fecha ISO a formato local (YYYY-MM-DD)
export const toDateInput = (isoDate, fallback = '') => {
  if (!isoDate) return fallback;
  return new Date(isoDate).toISOString().slice(0, 10);
};