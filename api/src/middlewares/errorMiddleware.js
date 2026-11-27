import { ERROR_MESSAGES } from '@trip-math/com';

// 1. Middleware para rutas inexistentes (404)
// Se ejecuta si la petición no coincidió con ninguna de nuestras rutas definidas (/api/auth, /api/trips, etc.)
export const notFound = (req, res, next) => {
  const error = new Error(`${ERROR_MESSAGES.COMMON.ROUTE_NOT_FOUND} - ${req.originalUrl}`);
  res.status(404);
  next(error); // Al pasar un argumento a next(error), Express salta directo al manejador de errores de abajo
};

// 2. Manejador global de errores (siempre lleva 4 parámetros: err, req, res, next)
export const errorHandler = (err, req, res, next) => {
  // Si el controlador no fijó un código de error específico (sigue en 200), asumimos error interno 500
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message || ERROR_MESSAGES.COMMON.INTERNAL_SERVER_ERROR;

  // Caso A: Alguien pasa un ID con formato inválido para MongoDB (CastError)
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    statusCode = 404;
    message = ERROR_MESSAGES.COMMON.INVALID_ID;
  }

  // Caso B: Violación de campo único en MongoDB (código 11000: email o teléfono duplicado)
  if (err.code === 11000) {
    statusCode = 400;
    const duplicatedField = Object.keys(err.keyValue || {})[0];
    message =
      duplicatedField === 'phone'
        ? ERROR_MESSAGES.AUTH.PHONE_ALREADY_EXISTS
        : duplicatedField === 'email'
        ? ERROR_MESSAGES.AUTH.EMAIL_ALREADY_EXISTS
        : ERROR_MESSAGES.AUTH.DUPLICATE_RECORD;
  }

  // Caso C: Fallo de validación del esquema de Mongoose (ej. contraseña corta o teléfono inválido)
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(', ');
  }

  res.status(statusCode).json({
    message,
    // Mostramos la traza técnica del error solo en desarrollo, nunca en producción
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
};