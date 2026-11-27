import generateToken from '../../utils/generateToken.js';
import User from '../../models/User.js';
import {
  ERROR_MESSAGES,
  normalizePhone,
  isValidPhone,
} from '@trip-math/com';

// @desc    Iniciar sesión con teléfono y contraseña
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { phone, password } = req.body;

    // 1. Comprobar que llegan teléfono y contraseña
    if (!phone || !password) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.AUTH.MISSING_FIELDS);
    }

    // 2. Normalizar y validar formato español (+34...)
    const normalizedPhone = normalizePhone(phone);
    if (!isValidPhone(normalizedPhone)) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.AUTH.INVALID_PHONE);
    }

    // 3. Buscar usuario por teléfono pidiendo explícitamente +password (tiene select: false en el modelo)
    const user = await User.findOne({ phone: normalizedPhone }).select('+password');

    // 4. Verificar existencia y contraseña (mismo error genérico por seguridad)
    if (!user || !(await user.matchPassword(password))) {
      res.status(401);
      throw new Error(ERROR_MESSAGES.AUTH.INVALID_CREDENTIALS);
    }

    // 5. Devolver datos del usuario + token JWT
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      token: generateToken(user._id),
    });
  } catch (error) {
    next(error);
  }
};

export default loginUser;