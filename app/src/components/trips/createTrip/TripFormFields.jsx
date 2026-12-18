import { Compass, MapPin, Calendar, Wallet, FileText } from 'lucide-react';

// Campos del formulario de viaje
export const TripFormFields = ({ formData, submitting, onChange }) => (
  <>
    <label className="form-control w-full">
      <div className="label">
        <span className="label-text font-medium">Título del viaje *</span>
      </div>
      <div className="input input-bordered flex items-center gap-2">
        <Compass className="w-4 h-4 text-base-content/50" />
        <input
          type="text"
          name="title"
          placeholder="Ej. Escapada a Roma"
          className="grow"
          value={formData.title}
          onChange={onChange}
          disabled={submitting}
        />
      </div>
    </label>

    <label className="form-control w-full">
      <div className="label">
        <span className="label-text font-medium">Destino *</span>
      </div>
      <div className="input input-bordered flex items-center gap-2">
        <MapPin className="w-4 h-4 text-base-content/50" />
        <input
          type="text"
          name="destination"
          placeholder="Ej. Roma, Italia"
          className="grow"
          value={formData.destination}
          onChange={onChange}
          disabled={submitting}
        />
      </div>
    </label>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <label className="form-control w-full">
        <div className="label">
          <span className="label-text font-medium">Fecha salida</span>
        </div>
        <div className="input input-bordered flex items-center gap-2">
          <Calendar className="w-4 h-4 text-base-content/50 shrink-0" />
          <input
            type="date"
            name="startDate"
            className="grow text-lg"
            value={formData.startDate}
            onChange={onChange}
            disabled={submitting}
          />
        </div>
      </label>

      <label className="form-control w-full">
        <div className="label">
          <span className="label-text font-medium">Fecha vuelta</span>
        </div>
        <div className="input input-bordered flex items-center gap-2">
          <Calendar className="w-4 h-4 text-base-content/50 shrink-0" />
          <input
            type="date"
            name="endDate"
            min={formData.startDate || undefined}
            className="grow text-lg"
            value={formData.endDate}
            onChange={onChange}
            disabled={submitting}
          />
        </div>
      </label>
    </div>

    <div className="grid grid-cols-3 gap-3">
      <label className="form-control col-span-2">
        <div className="label">
          <span className="label-text font-medium">Presupuesto por persona</span>
        </div>
        <div className="input input-bordered flex items-center gap-2">
          <Wallet className="w-4 h-4 text-base-content/50" />
          <input
            type="number"
            name="budget"
            min="1"
            step="1"
            placeholder="Ej. 300"
            className="grow"
            value={formData.budget}
            onChange={onChange}
            disabled={submitting}
          />
        </div>
      </label>

      <label className="form-control text-center col-span-1">
        <div className="label">
          <span className="label-text font-medium">Moneda</span>
        </div>
        <select
          name="currency"
          className="select select-bordered w-full"
          value={formData.currency || 'EUR'}
          disabled
        >
          <option value="EUR">EUR (€)</option>
          <option value="USD">USD ($)</option>
          <option value="GBP">GBP (£)</option>
        </select>
      </label>
    </div>

    <label className="form-control w-full">
      <div className="label">
        <span className="label-text font-medium">Notas o descripción (opcional)</span>
      </div>
      <div className="relative">
        <FileText className="w-4 h-4 text-base-content/50 absolute left-3 top-3" />
        <textarea
          name="description"
          rows="2"
          placeholder="Vuelos, alojamiento, detalles del grupo..."
          className="textarea textarea-bordered w-full pl-9"
          value={formData.description}
          onChange={onChange}
          disabled={submitting}
        />
      </div>
    </label>
  </>
);