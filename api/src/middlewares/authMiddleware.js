import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ERROR_MESSAGES } from '@trip-math/com';

export const protect = async (req, res, next) => {
  try {
    // 1. Comprobar que la cabecera Authorization tiene el formato Bearer
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith('Bearer ')) {
      res.status(401);
      throw new Error(ERROR_MESSAGES.AUTH.NOT_AUTHORIZED);
    }

    // 2. Extraer el token de la cabecera Authorization
    const token = authorization.split(' ')[1];

    // 3. Verificar la firma y la validez del token
    let decoded;

    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      res.status(401);
      throw new Error(ERROR_MESSAGES.AUTH.NOT_AUTHORIZED_TOKEN);
    }

    // 4. Buscar al usuario en la base de datos
    // La contraseña se excluye gracias a select: false en User.js
    req.user = await User.findById(decoded.id);

    // Comprobar que el usuario sigue existiendo
    if (!req.user) {
      res.status(401);
      throw new Error(ERROR_MESSAGES.AUTH.USER_NOT_FOUND);
    }

    // 5. Autenticación correcta: continuar con el controlador
    next();
  } catch (error) {
    // Delegar la gestión del error al middleware global
    next(error);
  }
};