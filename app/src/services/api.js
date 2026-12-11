const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem('tripmath_token');

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(`${API_URL}${endpoint}`, config);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || 'Error inesperado en la comunicación con el servidor');
  }

  return data;
};