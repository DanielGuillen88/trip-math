import { Link } from 'react-router-dom';
import { Compass, LogOut, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <header className="navbar bg-base-100 shadow-sm border-b border-base-200 px-4 sm:px-8">
      <div className="flex-1">
        <Link to="/" className="btn btn-ghost text-2xl font-bold text-primary gap-2">
          <Compass className="w-6 h-6" />
          Trip Math
        </Link>
      </div>

      {user && (
        <div className="flex-none flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xl text-base-content/80">
            <User className="w-6 h-6" />
            <span className="font-medium">Hola, {user.name}!</span>
          </div>
          <button
            onClick={logout}
            className="btn btn-ghost text-xl btn-sm text-error gap-1"
            title="Cerrar sesión"
          >
            <LogOut className="w-6 h-6" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      )}
    </header>
  );
};