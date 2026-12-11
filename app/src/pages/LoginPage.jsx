import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, Phone, Lock, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login({ identifier, password });
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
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
            <h1 className="text-2xl font-bold">Bienvenido a Trip Math</h1>
            <p className="text-sm text-base-content/70">
              Divide gastos de viaje sin complicaciones
            </p>
          </div>

          {error && (
            <div role="alert" className="alert alert-error text-sm py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="form-control w-full">
              <div className="label">
                <span className="label-text font-medium">Teléfono o Email</span>
              </div>
              <div className="input input-bordered flex items-center gap-2">
                <Phone className="w-4 h-4 text-base-content/50" />
                <input
                  type="text"
                  placeholder="600 11 22 33 o tu@email.com"
                  className="grow"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
              </div>
            </label>

            <label className="form-control w-full">
              <div className="label">
                <span className="label-text font-medium">Contraseña</span>
              </div>
              <div className="input input-bordered flex items-center gap-2">
                <Lock className="w-4 h-4 text-base-content/50" />
                <input
                  type="password"
                  placeholder="••••••••"
                  className="grow"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary w-full mt-2"
            >
              {submitting ? <span className="loading loading-spinner loading-sm" /> : 'Iniciar sesión'}
            </button>
          </form>

          <p className="text-center text-sm mt-4">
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