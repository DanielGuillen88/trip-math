import { MapPin, Calendar, Users, Plus, Wallet } from 'lucide-react';

export const TripHeaderCard = ({
  trip,
  membersCount,
  formatDate,
  formatMoney,
  budgetStats,
  onAddExpense,
}) => {
  const {
    myPersonalSpent,
    mySharedShare,
    myTotalTripCost,
    tripBudgetPerPerson,
    rawBudgetPercent,
    budgetBarPercent,
    isOverBudget,
    remainingBudget,
    availableBudgetPercent,
    personalPctOfTotal,
    sharedPctOfTotal,
  } = budgetStats;

  return (
    <section className="card bg-base-100 shadow-md">
      <div className="card-body p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold">{trip.title}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-base-content/70">
              <span className="flex items-center gap-1">
                <MapPin className="w-4 h-4 text-primary" />
                {trip.destination}
              </span>
              {(trip.startDate || trip.endDate) && (
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4 text-primary" />
                  {formatDate(trip.startDate)} – {formatDate(trip.endDate)}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Users className="w-4 h-4 text-primary" />
                {membersCount} {membersCount === 1 ? 'miembro' : 'miembros'}
              </span>
            </div>
            {trip.description && (
              <p className="text-sm text-base-content/70 pt-1">{trip.description}</p>
            )}
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onAddExpense}
              className="btn btn-primary btn-sm sm:btn-md gap-2"
            >
              <Plus className="w-4 h-4" />
              Añadir gasto
            </button>
          </div>
        </div>

        {tripBudgetPerPerson > 0 && (
          <div className="pt-3 border-t border-base-200 space-y-2.5">
            <span className="flex items-center gap-1.5 font-medium text-base-content">
              <Wallet className="w-4 h-4 text-primary shrink-0" />
              Cálculo de mis gastos (personal y compartido) del presupuesto fijado:
            </span>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/70">
                <span className="flex items-center gap-1.5">
                  <span
                    className={`inline-block w-2.5 h-2.5 rounded-full ${
                      isOverBudget
                        ? 'bg-error'
                        : budgetBarPercent >= 80
                        ? 'bg-warning'
                        : 'bg-success'
                    }`}
                  />
                  {isOverBudget ? 'Gastos excedidos:' : 'Mis gastos:'}{' '}
                  <strong className={isOverBudget ? 'text-error' : ''}>
                    {formatMoney(myTotalTripCost)}
                  </strong>{' '}
                  ({rawBudgetPercent}%)
                </span>

                <span className="flex items-center gap-1.5">
                  <span
                    className={`inline-block w-2.5 h-2.5 rounded-full ${
                      isOverBudget ? 'bg-error' : 'bg-emerald-700'
                    }`}
                  />
                  {isOverBudget ? 'Nada disponible:' : 'Disponible:'}{' '}
                  <strong className={isOverBudget ? 'text-error' : ''}>
                    {formatMoney(remainingBudget)}
                  </strong>{' '}
                  ({availableBudgetPercent}%)
                </span>
              </div>

              <progress
                className={`progress w-full h-2.5 ${
                  isOverBudget
                    ? 'progress-error'
                    : budgetBarPercent >= 80
                    ? 'progress-warning'
                    : 'progress-success'
                }`}
                value={myTotalTripCost}
                max={tripBudgetPerPerson}
              />
            </div>

            <div className="space-y-1 pt-0.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-base-content/70">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-secondary" />
                  Gasto personal: <strong>{personalPctOfTotal}%</strong> ({formatMoney(myPersonalSpent)})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-primary" />
                  Mi parte compartida: <strong>{sharedPctOfTotal}%</strong> ({formatMoney(mySharedShare)})
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-base-200 overflow-hidden flex">
                {myTotalTripCost > 0 && (
                  <>
                    <div
                      className="bg-secondary h-full transition-all"
                      style={{ width: `${personalPctOfTotal}%` }}
                      title={`Personal: ${personalPctOfTotal}%`}
                    />
                    <div
                      className="bg-primary h-full transition-all"
                      style={{ width: `${sharedPctOfTotal}%` }}
                      title={`Compartido: ${sharedPctOfTotal}%`}
                    />
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};