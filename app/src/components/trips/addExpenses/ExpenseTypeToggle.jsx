import { Lock, Globe } from 'lucide-react';

// Alternar entre gasto personal y compartido
export const ExpenseTypeToggle = ({ value, disabled, onChange }) => (
  <div className="grid grid-cols-2 gap-2 p-1 bg-base-200 rounded-xl">
    <button
      type="button"
      onClick={() => onChange('personal')}
      disabled={disabled}
      className={`btn btn-sm border-0 gap-1.5 ${
        value === 'personal'
          ? 'btn-primary shadow-sm'
          : 'btn-ghost text-base-content/70'
      }`}
    >
      <Lock className="w-4 h-4" />
      Personal
    </button>
    <button
      type="button"
      onClick={() => onChange('shared')}
      disabled={disabled}
      className={`btn btn-sm border-0 gap-1.5 ${
        value === 'shared'
          ? 'btn-primary shadow-sm'
          : 'btn-ghost text-base-content/70'
      }`}
    >
      <Globe className="w-4 h-4" />
      Compartido
    </button>
  </div>
);