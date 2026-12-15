import { ERROR_MESSAGES } from '@trip-math/com';

// Middleware para rutas inexistentes
export const notFound = (req, res, next) => {
  res.status(404);

  next(
    new Error(
      `${ERROR_MESSAGES.COMMON.ROUTE_NOT_FOUND} - ${req.originalUrl}`
    )
  );
};

// Middleware global de errores
export const errorHandler = (err, req, res, next) => {
  // Evitar enviar una respuesta si ya se enviaron las cabeceras
  if (res.headersSent) {
    return next(err);
  }

  // Obtener el código HTTP del error
  const errorStatus = err.statusCode ?? err.status;

  let statusCode =
    errorStatus >= 400 && errorStatus <= 599
      ? errorStatus
      : res.statusCode >= 400 && res.statusCode <= 599
        ? res.statusCode
        : 500;

  let message =
    err.message || ERROR_MESSAGES.COMMON.INTERNAL_SERVER_ERROR;

  // 1. Identificador de MongoDB inválido
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    statusCode = 400;
    message = ERROR_MESSAGES.COMMON.INVALID_ID;
  }

  // 2. Campo único duplicado en MongoDB
  if (err.code === 11000) {
    statusCode = 409;

    const duplicatedField = Object.keys(err.keyValue || {})[0];

    message =
      duplicatedField === 'phone'
        ? ERROR_MESSAGES.AUTH.PHONE_ALREADY_EXISTS
        : duplicatedField === 'email'
          ? ERROR_MESSAGES.AUTH.EMAIL_ALREADY_EXISTS
          : ERROR_MESSAGES.AUTH.DUPLICATE_RECORD;
  }

  // 3. Error de validación de Mongoose
  if (err.name === 'ValidationError') {
    statusCode = 400;

    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(', ');
  }

  const isProduction = process.env.NODE_ENV === 'production';

  // 4. Proteger información sensible en producción
  if (statusCode >= 500) {
    console.error(err);

    if (isProduction) {
      message = ERROR_MESSAGES.COMMON.INTERNAL_SERVER_ERROR;
    }
  }

  // 5. Enviar respuesta al cliente
  res.status(statusCode).json({
    message,
    ...(!isProduction && { stack: err.stack }),
  });
};