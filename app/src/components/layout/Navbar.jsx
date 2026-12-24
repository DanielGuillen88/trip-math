import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Compass, LogOut, User, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const [theme, setTheme] = useState(
    () => localStorage.getItem('trip-math-theme') || 'dark'
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('trip-math-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';

    if (!document.startViewTransition) {
      setTheme(nextTheme);
      return;
    }

    document.startViewTransition(() => {
      document.documentElement.setAttribute('data-theme', nextTheme);
      localStorage.setItem('trip-math-theme', nextTheme);
      setTheme(nextTheme);
    });
  };

  return (
    <header className="navbar bg-base-100 shadow-sm border-b border-base-200 px-4 sm:px-8">
      <div className="flex-1">
        <Link to="/" className="btn btn-ghost text-2xl font-bold text-primary gap-2">
          <Compass className="w-6 h-6" />
          Trip Math
        </Link>
      </div>
      {/* Saludo personalizado al usuario */}
      <div className="flex-none flex items-center gap-2 sm:gap-3">
        {user && (
          <div className="hidden sm:flex items-center gap-2 text-xl text-base-content/80">
            <User className="w-6 h-6" />
            <span className="font-medium">Hola, {user.name}!</span>
          </div>
        )}
        {/* Boton modo oscuro/claro */}
        <button
          type="button"
          onClick={toggleTheme}
          className="btn btn-ghost btn-circle btn-sm text-base-content/70 hover:text-primary"
          title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        >
          {theme === 'dark' ? (
            <Sun className="w-5 h-5" />
          ) : (
            <Moon className="w-5 h-5" />
          )}
        </button>
        
        {/* Boton cerrar sesion */}
        {user && (
          <button
            onClick={logout}
            className="btn btn-ghost text-xl btn-sm text-error gap-1"
            title="Cerrar sesión"
          >
            <LogOut className="w-6 h-6" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        )}
      </div>
    </header>
  );
};