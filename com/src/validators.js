export const PHONE_REGEX = /^\+?[0-9]{9,15}$/;

export const normalizePhone = (phone) => {
  if (typeof phone !== 'string') return '';
  return phone.replace(/\s+/g, '').trim();
};

export const isValidPhone = (phone) => {
  return PHONE_REGEX.test(normalizePhone(phone));
};