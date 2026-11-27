import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ERROR_MESSAGES } from '@trip-math/com';

export const protect = async (req, res, next) => {
  let token;

  // 1. Comprobamos si la petición trae la cabecera Authorization con el formato "Bearer <token>"
    // Es el estándar mundial en APIs REST.
    // El frontend guarda el token al hacer login y lo envía en cada petición privada dentro de esta cabecera.
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // 2. Separamos la palabra "Bearer" del token real usando el espacio en blanco
      // Ejemplo: "Bearer eyJhbGci..." -> ["Bearer", "eyJhbGci..."] -> nos quedamos con la posición [1]
      token = req.headers.authorization.split(' ')[1];

      // 3. Verificamos la firma del token usando nuestra clave secreta del .env
      // Si el token fue manipulado o ha caducado, jwt.verify lanza un error y salta al catch
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // 4. Buscamos al usuario en la base de datos por el ID que venía dentro del token
      // Gracias a select: false en User.js, la contraseña ya viene excluida
      req.user = await User.findById(decoded.id);

      // Si el usuario fue borrado de la base de datos aunque su token siga vigente
      if (!req.user) {
        return res.status(401).json({ message: ERROR_MESSAGES.AUTH.USER_NOT_FOUND });
      }

      // 5. Todo correcto: inyectamos req.user y dejamos pasar la petición al controlador
      return next();
    } catch (error) {
      return res.status(401).json({ message: ERROR_MESSAGES.AUTH.NOT_AUTHORIZED });
    }
  }

  // Si ni siquiera envió cabecera Authorization con Bearer
  return res.status(401).json({ message: ERROR_MESSAGES.AUTH.NOT_AUTHORIZED });
};