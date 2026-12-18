import { Users, Check } from 'lucide-react';

// Componente para dividir un gasto compartido entre los miembros del viaje
export const ExpenseSharedSplit = ({
  formData,
  normalizedMembers,
  currentUserId,
  currency,
  submitting,
  onChange,
  onSplitTypeChange,
  onToggleParticipant,
  onExactChange,
}) => {
  const totalAmount = Number(formData.amount) || 0;
  const equalShare =
    formData.selectedMembers.length > 0
      ? totalAmount / formData.selectedMembers.length
      : 0;

  const exactSum = normalizedMembers.reduce(
    (sum, m) => sum + (Number(formData.exactAmounts[m._id]) || 0),
    0
  );
  const exactDiff = Number((totalAmount - exactSum).toFixed(2));

  return (
    <div className="space-y-3 pt-2 border-t border-base-200">
      <label className="form-control w-full">
        <div className="label py-1">
          <span className="label-text font-medium">Pagado por</span>
        </div>
        <select
          name="paidBy"
          className="select select-bordered select-sm w-full"
          value={formData.paidBy}
          onChange={onChange}
          disabled={submitting}
        >
          {normalizedMembers.map((m) => (
            <option key={m._id} value={m._id}>
              {m.name} {m._id === currentUserId ? '(Tú)' : ''}
            </option>
          ))}
        </select>
      </label>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="label-text font-medium flex items-center gap-1.5">
            <Users className="w-4 h-4 text-primary" />
            Dividir entre
          </span>
          <div className="join">
            <button
              type="button"
              onClick={() => onSplitTypeChange('equal')}
              className={`btn btn-xs join-item ${
                formData.splitType === 'equal' ? 'btn-primary' : 'btn-ghost'
              }`}
            >
              Partes iguales
            </button>
            <button
              type="button"
              onClick={() => onSplitTypeChange('exact')}
              className={`btn btn-xs join-item ${
                formData.splitType === 'exact' ? 'btn-primary' : 'btn-ghost'
              }`}
            >
              Importes exactos
            </button>
          </div>
        </div>

        {formData.splitType === 'equal' ? (
          <div className="bg-base-200/60 rounded-xl p-2.5 space-y-1.5 max-h-44 overflow-y-auto">
            {normalizedMembers.map((m) => {
              const isChecked = formData.selectedMembers.includes(m._id);
              return (
                <button
                  key={m._id}
                  type="button"
                  onClick={() => onToggleParticipant(m._id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-lg transition-colors ${
                    isChecked
                      ? 'bg-base-100 shadow-xs font-medium'
                      : 'opacity-60 hover:opacity-90'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center border ${
                        isChecked
                          ? 'bg-primary border-primary text-primary-content'
                          : 'border-base-content/30'
                      }`}
                    >
                      {isChecked && <Check className="w-3 h-3" />}
                    </span>
                    {m.name}
                  </span>
                  <span className="text-sm font-semibold text-primary">
                    {isChecked
                      ? `${equalShare.toFixed(2)} ${currency}`
                      : `0.00 ${currency}`}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="bg-base-200/60 rounded-xl p-2.5 space-y-2 max-h-48 overflow-y-auto">
            {normalizedMembers.map((m) => (
              <div
                key={m._id}
                className="flex items-center justify-between gap-3 bg-base-100 px-3 py-1.5 rounded-lg"
              >
                <span className="text-lg font-medium truncate">{m.name}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    className="input input-bordered input-xs w-24 text-right"
                    value={formData.exactAmounts[m._id] ?? ''}
                    onChange={(e) => onExactChange(m._id, e.target.value)}
                    disabled={submitting}
                  />
                  <span className="text-sm text-base-content/60">{currency}</span>
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between text-sm px-1 pt-1">
              <span className="text-base-content/70">
                Asignado:{' '}
                <strong>
                  {exactSum.toFixed(2)} {currency}
                </strong>
              </span>
              <span
                className={`font-semibold ${
                  Math.abs(exactDiff) <= 0.01
                    ? 'text-success'
                    : exactDiff > 0
                    ? 'text-warning'
                    : 'text-error'
                }`}
              >
                {Math.abs(exactDiff) <= 0.01
                  ? 'Cuadrado'
                  : exactDiff > 0
                  ? `Faltan ${exactDiff.toFixed(2)} ${currency}`
                  : `Sobran ${Math.abs(exactDiff).toFixed(2)} ${currency}`}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};