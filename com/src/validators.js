// Exige el prefijo +34 seguido de 9 dígitos españoles válidos (empezando por 6, 7, 8 o 9)
export const PHONE_REGEX = /^\+34[6789][0-9]{8}$/;

// Exige correo electrónico válido (formato básico)
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Exige al menos nombre y apellido (mínimo 2 palabras), permitiendo tildes, ñ, ç, espacios, guiones y apóstrofos
export const FULL_NAME_REGEX = /^[A-Za-zÀ-ÖØ-öø-ÿ]+(?:[.' -][A-Za-zÀ-ÖØ-öø-ÿ]+)+$/;

// Exige al menos 6 caracteres y como mínimo un dígito numérico
export const PASSWORD_REGEX = /^(?=.*\d).{6,}$/;

export const isValidString = (value) => {
    return typeof value === 'string' && value.trim().length > 0;
};

export const normalizePhone = (phone) => {
  if (typeof phone !== 'string') return '';

  // 1. Elimina espacios en blanco, guiones y paréntesis (ej. "0034 612-34-56-78" -> "0034612345678")
  let cleaned = phone.replace(/[\s\-()]+/g, '').trim();

  // 2. Si empieza por 0034, lo convierte en +34
  if (cleaned.startsWith('0034')) {
    cleaned = '+34' + cleaned.slice(4);
  }

  // 3. Si el usuario escribió solo los 9 dígitos españoles sin prefijo (ej. "612345678"), añade "+34"
  if (/^[6789][0-9]{8}$/.test(cleaned)) {
    cleaned = '+34' + cleaned;
  }

  return cleaned;
};

export const isValidPhone = (phone) => {
  return PHONE_REGEX.test(normalizePhone(phone));
};

export const isValidEmail = (email) => {
  if (typeof email !== 'string') return false;
  return EMAIL_REGEX.test(email.trim());
};

export const isValidFullName = (name) => {
  if (typeof name !== 'string') return false;
  return FULL_NAME_REGEX.test(name.trim());
};

export const isValidPassword = (password) => {
  if (typeof password !== 'string') return false;
  return PASSWORD_REGEX.test(password);
};

// Formatea fecnas forma corta y legible
export const formatDateRange = (startDate, endDate) => {
    if (!startDate && !endDate) return null;
    const fmt = (d) =>
      new Date(d).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
    if (startDate && endDate) return `${fmt(startDate)} – ${fmt(endDate)}`;
    if (startDate) return `Desde ${fmt(startDate)}`;
    return `Hasta ${fmt(endDate)}`;
  };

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

// Valida que las fechas (si existen) sean válidas y que endDate no sea anterior a startDate
export const isValidDateRange = (startDate, endDate) => {
  if (!startDate && !endDate) return true;
  if (startDate && Number.isNaN(new Date(startDate).getTime())) return false;
  if (endDate && Number.isNaN(new Date(endDate).getTime())) return false;
  if (startDate && endDate && new Date(endDate) < new Date(startDate)) return false;
  return true;
};

// Si falta una de las dos fechas, la completa con la otra; si faltan ambas, usa fallback (ej. hoy)
export const normalizeDateRange = (startDate, endDate, fallback = '') => {
  const start = startDate || endDate || fallback;
  const end = endDate || startDate || fallback;
  return { startDate: start, endDate: end };
};

// Valida que el presupuesto sea un número entero estricto mayor o igual que 1
export const isValidBudget = (budget) => {
  if (typeof budget !== 'number' && typeof budget !== 'string') {
    return false;
  }

  const numericBudget = Number(budget);

  return Number.isInteger(numericBudget) && numericBudget >= 1;
};