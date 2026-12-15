import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ERROR_MESSAGES } from '@trip-math/com';

export const protect = async (req, res, next) => {
  try {
    // 1. Validar la cabecera Authorization
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith('Bearer ')) {
      res.status(401);
      throw new Error(ERROR_MESSAGES.AUTH.NOT_AUTHORIZED);
    }

    // 2. Extraer el token
    const token = authorization.split(' ')[1];

    // 3. Comprobar la configuración del servidor
    if (!process.env.JWT_SECRET) {
      res.status(500);
      throw new Error(ERROR_MESSAGES.COMMON.INTERNAL_SERVER_ERROR);
    }

    // 4. Verificar la firma y la validez del token
    let decoded;

    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      res.status(401);
      throw new Error(ERROR_MESSAGES.AUTH.NOT_AUTHORIZED_TOKEN);
    }

    // 5. Buscar al usuario en la base de datos
    req.user = await User.findById(decoded.id);

    if (!req.user) {
      res.status(401);
      throw new Error(ERROR_MESSAGES.AUTH.USER_NOT_FOUND);
    }

    // 6. Continuar con el controlador
    next();
  } catch (error) {
    next(error);
  }
};