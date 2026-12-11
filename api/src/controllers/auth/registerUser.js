import generateToken from '../../utils/generateToken.js';
import User from '../../models/User.js';
import { ERROR_MESSAGES, normalizePhone, isValidPhone, isValidFullName, isValidEmail, isValidPassword} from '@trip-math/com';

// @desc    Registrar un nuevo usuario
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const { name, email, phone, password } = req.body;

    // 1. Validar que llegan todos los campos obligatorios
    // if (!name || !email || !phone || !password) {
    //   res.status(400);
    //   throw new Error(ERROR_MESSAGES.AUTH.MISSING_FIELDS);
    // }

    // 2. Validar formato de nombre y apellido con nuestra regla compartida
    if (!isValidFullName(name)) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.AUTH.INVALID_NAME);
    }

    // 3. Normalizar y validar el teléfono español (+34...)
    const normalizedPhone = normalizePhone(phone);
    if (!isValidPhone(normalizedPhone)) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.AUTH.INVALID_PHONE);
    }

    // 4. Validar longitud mínima de contraseña
    if (!isValidPassword(password)) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.AUTH.INVALID_PASSWORD);
    }

    // 5. Comprobar si el correo electrónico ya existe
    if (!isValidEmail(email)) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.AUTH.INVALID_EMAIL);
    }

    const emailExists = await User.findOne({ email: email.toLowerCase().trim() });
    if (emailExists) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.AUTH.EMAIL_ALREADY_EXISTS);
    }

    // 6. Comprobar si el número de teléfono ya existe
    const phoneExists = await User.findOne({ phone: normalizedPhone });
    if (phoneExists) {
      res.status(400);
      throw new Error(ERROR_MESSAGES.AUTH.PHONE_ALREADY_EXISTS);
    }

    // 7. Crear el usuario (el pre-save hook encriptará la contraseña automáticamente)
    const user = await User.create({
      name: name.trim(),
      email,
      phone: normalizedPhone,
      password,
    });

    // 8. Responder con 201 (Created) y el token listo para usar
    res.status(201).json({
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

export default registerUser;