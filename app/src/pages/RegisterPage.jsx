import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, User, Mail, Phone, Lock, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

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
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await register(formData);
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
            <h1 className="text-2xl font-bold">Crear cuenta</h1>
            <p className="text-sm text-base-content/70">
              Usa tu teléfono para que tus amigos puedan invitarte a viajes
            </p>
          </div>

          {error && (
            <div role="alert" className="alert alert-error text-sm py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <label className="form-control w-full">
              <div className="label">
                <span className="label-text font-medium">Nombre y Apellido</span>
              </div>
              <div className="input input-bordered flex items-center gap-2">
                <User className="w-4 h-4 text-base-content/50" />
                <input
                  type="text"
                  name="name"
                  placeholder="Daniel Guillén"
                  className="grow"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />
              </div>
            </label>

            <label className="form-control w-full">
              <div className="label">
                <span className="label-text font-medium">Teléfono móvil</span>
              </div>
              <div className="input input-bordered flex items-center gap-2">
                <Phone className="w-4 h-4 text-base-content/50" />
                <input
                  type="tel"
                  name="phone"
                  placeholder="633 11 22 33"
                  className="grow"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>
            </label>

            <label className="form-control w-full">
              <div className="label">
                <span className="label-text font-medium">Email</span>
              </div>
              <div className="input input-bordered flex items-center gap-2">
                <Mail className="w-4 h-4 text-base-content/50" />
                <input
                  type="email"
                  name="email"
                  placeholder="daniel@tripmath.es"
                  className="grow"
                  value={formData.email}
                  onChange={handleChange}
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
                  name="password"
                  placeholder="Mínimo 6 caracteres y 1 número"
                  className="grow"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
              </div>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary w-full mt-2"
            >
              {submitting ? <span className="loading loading-spinner loading-sm" /> : 'Registrarme'}
            </button>
          </form>

          <p className="text-center text-sm mt-4">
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