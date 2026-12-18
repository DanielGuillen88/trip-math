import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, User, Mail, Phone, Lock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { ERROR_MESSAGES, isValidFullName, isValidPhone, isValidEmail, isValidPassword } from '@trip-math/com';

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, []);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // 1. Validaciones previas en cliente
    if (!isValidFullName(formData.name)) {
      setError(ERROR_MESSAGES.AUTH.INVALID_NAME);
      return;
    }
    if (!isValidPhone(formData.phone)) {
      setError(ERROR_MESSAGES.AUTH.INVALID_PHONE);
      return;
    }
    if (!isValidEmail(formData.email)) {
      setError(ERROR_MESSAGES.AUTH.INVALID_EMAIL);
      return;
    }
    if (!isValidPassword(formData.password)) {
      setError(ERROR_MESSAGES.AUTH.INVALID_PASSWORD);
      return;
    }

    // 2. Llamada a la API y transición suave
    setSubmitting(true);
    try {
      await register(formData);
      setSuccess('¡Registro completado con éxito! Preparando tus viajes...');

      redirectTimerRef.current = setTimeout(() => {
        navigate('/');
      }, 3000);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-200 flex items-center justify-center p-4">
      <div className="card w-full max-w-md bg-base-100 shadow-xl">
        <div className="card-body">
          <div className="flex flex-col items-center text-center mb-4">
            <div className="p-3 bg-primary/10 rounded-full text-primary mb-2">
              <Compass className="w-8 h-8" />
            </div>
            <h1 className="text-3xl font-bold">Registrate en Trip Math</h1>
            <p className="text-xl text-base-content/70">
              Usa tu teléfono para que tus amigos puedan invitarte a viajes
            </p>
          </div>

          {error && (
            <div role="alert" className="alert alert-error text-xl py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div role="alert" className="alert alert-success text-xl py-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-3">
            <label className="form-control w-full">
              <div className="label">
                <span className="label-text font-large text-xl">Nombre y Apellido</span>
              </div>
              <div className="input input-bordered flex items-center gap-2">
                <User className="w-4 h-4 text-base-content/50" />
                <input
                  type="text"
                  name="name"
                  placeholder="Ejemplo: Daniel Guillén"
                  className="grow"
                  value={formData.name}
                  onChange={handleChange}
                  disabled={submitting || Boolean(success)}
                />
              </div>
            </label>

            <label className="form-control w-full">
              <div className="label">
                <span className="label-text font-large text-xl">Teléfono móvil</span>
              </div>
              <div className="input input-bordered flex items-center gap-2">
                <Phone className="w-4 h-4 text-base-content/50" />
                <input
                  type="tel"
                  name="phone"
                  placeholder="Ejemplo: 633 11 22 33"
                  className="grow"
                  value={formData.phone}
                  onChange={handleChange}
                  disabled={submitting || Boolean(success)}
                />
              </div>
            </label>

            <label className="form-control w-full">
              <div className="label">
                <span className="label-text font-large text-xl">Email</span>
              </div>
              <div className="input input-bordered flex items-center gap-2">
                <Mail className="w-4 h-4 text-base-content/50" />
                <input
                  type="email"
                  name="email"
                  placeholder="Ejemplo: daniel@tripmath.es"
                  className="grow"
                  value={formData.email}
                  onChange={handleChange}
                  disabled={submitting || Boolean(success)}
                />
              </div>
            </label>

            <label className="form-control w-full">
              <div className="label">
                <span className="label-text font-large text-xl">Contraseña</span>
              </div>
              <div className="input input-bordered flex items-center gap-2">
                <Lock className="w-4 h-4 text-base-content/50" />
                <input
                  type="password"
                  name="password"
                  placeholder="Mínimo 6 caracteres"
                  className="grow"
                  value={formData.password}
                  onChange={handleChange}
                  disabled={submitting || Boolean(success)}
                />
              </div>
            </label>

            <button
              type="submit"
              disabled={submitting || Boolean(success)}
              className="btn btn-primary text-xl w-full mt-2"
            >
              {success ? (
                'Redirigiendo...'
              ) : submitting ? (
                <span className="loading loading-spinner loading-sm" />
              ) : (
                'Registrarme'
              )}
            </button>
          </form>

          <p className="text-center text-xl mt-4">
            ¿Ya tienes cuenta?{' '}
            <Link to="/login" className="link link-primary font-semibold">
              Inicia sesión
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};