import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { normalizePhone, PHONE_REGEX, FULL_NAME_REGEX, ERROR_MESSAGES } from '@trip-math/com';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, ERROR_MESSAGES.AUTH.MISSING_FIELDS],
      trim: true,
      match: [FULL_NAME_REGEX, ERROR_MESSAGES.AUTH.INVALID_FULL_NAME],
    },
    email: {
      type: String,
      required: [true, ERROR_MESSAGES.AUTH.MISSING_FIELDS],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: [true, ERROR_MESSAGES.AUTH.MISSING_FIELDS],
      unique: true,
      trim: true,
      set: normalizePhone,
      match: [PHONE_REGEX, ERROR_MESSAGES.AUTH.INVALID_PHONE],
    },
    password: {
      type: String,
      required: [true, ERROR_MESSAGES.AUTH.MISSING_FIELDS],
      minlength: [6, ERROR_MESSAGES.AUTH.PASSWORD_TOO_SHORT],
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

// Hook previo al guardado: encripta la contraseña si ha cambiado
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Método de instancia para verificar la contraseña durante el login
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model('User', userSchema);