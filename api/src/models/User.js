import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre es obligatorio'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'El correo electrónico es obligatorio'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'El número de teléfono es obligatorio'],
      unique: true,
      trim: true,
      match: [/^\+?[0-9]{9,15}$/, 'Introduce un número de teléfono válido (sin espacios ni guiones)'],
    },
    password: {
      type: String,
      required: [true, 'La contraseña es requerida'],
      minlength: [6, 'La contraseña debe tener al menos 6 caracteres'],
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

// Hook previo al guardado: normaliza el teléfono y encripta la contraseña si ha cambiado
userSchema.pre('save', async function () {
  if (this.isModified('phone') && this.phone) {
    this.phone = this.phone.replace(/\s+/g, '');
  }

  if (!this.isModified('password')) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Método de instancia para verificar la contraseña durante el login
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model('User', userSchema);