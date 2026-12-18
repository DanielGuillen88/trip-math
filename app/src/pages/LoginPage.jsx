import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, Phone, Lock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { ERROR_MESSAGES, isValidPhone } from '@trip-math/com';
import { useAuth } from '../context/AuthContext.jsx';

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!isValidPhone(phone)) {
      setError(ERROR_MESSAGES.AUTH.INVALID_PHONE);
      return;
    }
    if (!password) {
      setError(ERROR_MESSAGES.AUTH.MISSING_FIELDS || 'Introduce tu contraseña');
      return;
    }

    setSubmitting(true);
    try {
      const userData = await login({ phone, password });
      setSuccess(`¡Hola de nuevo, ${userData.name.split(' ')[0]}! Entrando...`);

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
            <h1 className="text-3xl font-bold">Bienvenido a Trip Math</h1>
            <p className="text-xl text-base-content/70">
              Inicia sesión con tu número de móvil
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

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <label className="form-control w-full">
              <div className="label">
                <span className="label-text font-large text-xl">Teléfono móvil</span>
              </div>
              <div className="input input-bordered flex items-center gap-2">
                <Phone className="w-4 h-4 text-base-content/50" />
                <span className="text-lg font-semibold text-base-content/60 border-r border-base-300 pr-2">
                  +34
                </span>
                <input
                  type="tel"
                  placeholder="612 34 56 78"
                  className="grow"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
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
                  placeholder="••••••••"
                  className="grow"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
                'Entrando...'
              ) : submitting ? (
                <span className="loading loading-spinner loading-sm" />
              ) : (
                'Iniciar sesión'
              )}
            </button>
          </form>

          <p className="text-center text-xl mt-4">
            ¿Aún no tienes cuenta?{' '}
            <Link to="/register" className="link link-primary font-semibold">
              Regístrate aquí
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};