# Trip Math

[English](README.en.md)

**Trip Math** es una aplicación web full-stack para la gestión de viajes en grupo, control de presupuestos y reparto de gastos compartidos de forma clara, sencilla y privada.

---

## Características principales

* **Gestión de viajes y presupuestos:** Creación y edición de viajes con fechas, moneda y seguimiento del presupuesto fijo frente a gastos personales y compartidos.
* **Gastos personales y compartidos:** Registro de gastos con reparto entre participantes, edición y borrado con confirmación.
* **Balances inteligentes y privados:** Cada usuario visualiza únicamente las deudas en las que participa (*Lo que debo* / *Me deben*), con desglose por movimiento y fila de ajuste automática para pagos parciales o liquidaciones revocadas.
* **Liquidaciones (Settlements):**
  * Registro de pagos entre miembros (Bizum, efectivo, transferencia, etc.) con el pagador fijado al usuario autenticado.
  * Rellenado rápido y bloqueado directamente desde la pestaña de *Balances* (*Pagar* / *Pagar todo*).
  * Notas multi-concepto desplegables en lista y opción para revocar pagos.
* **Invitaciones y miembros con privacidad:**
  * Invitaciones por número de teléfono (mostrando solo el teléfono en invitaciones pendientes o rechazadas para proteger la privacidad).
  * Cancelación de invitaciones pendientes.
  * Expulsión de participantes (solo organizador) y salida voluntaria del viaje, validando en frontend y backend que el balance neto sea `0`.

---

## Stack tecnológico

* **Frontend:** React, React Router, Tailwind CSS, DaisyUI, Lucide React.
* **Backend:** Node.js, Express, MongoDB, Mongoose.
* **Utilidades compartidas:** `@trip-math/com` (validaciones, métodos de pago y mensajes de error).

---

## Estructura del proyecto

```text
trip-math/
├── app/                # Frontend (React + Vite)
│   └── src/
│       ├── components/ # Componentes modulares (trips/balances, settlements, members, etc.)
│       ├── context/    # Contexto de autenticación
│       ├── hooks/      # Hooks personalizados (useTripDetail, etc.)
│       ├── pages/      # Páginas principales (TripDetailPage, etc.)
│       └── services/   # Cliente API (apiRequest)
├── api/                # Backend (Express + Mongoose)
│   ├── controllers/    # Lógica de trips, expenses, settlements, invitations
│   ├── models/         # Modelos Trip, Expense, Settlement, Invitation
│   ├── routes/         # Rutas RESTful
│   └── utils/          # Cálculo de balances (calculateBalances.js)
└── com/                # Paquete compartido (@trip-math/com)
```

---

## Endpoints principales de la API

* **Viajes y miembros:**
  * `DELETE /api/trips/:id/members/:userId` — Expulsa a un miembro (solo organizador, sin deudas pendientes).
  * `DELETE /api/trips/:id/leave` — Permite abandonar el viaje voluntariamente (sin deudas pendientes).
* **Invitaciones:**
  * `POST /api/invitations` — Envía una invitación por teléfono.
  * `DELETE /api/invitations/:id` — Cancela una invitación pendiente (solo organizador).
* **Gastos y liquidaciones:**
  * `DELETE /api/expenses/:id` — Elimina un gasto.
  * `POST /api/settlements` — Registra un pago/liquidación.
  * `DELETE /api/settlements/:id` — Revoca una liquidación (el saldo vuelve a aparecer en Balances).

---

## Instalación y uso local

1. **Clonar el repositorio:**
   ```bash
   git clone <url-del-repositorio>
   cd trip-math
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno:**
   Crea los archivos `.env` necesarios en la API y en la app con la cadena de conexión a MongoDB, secreto JWT y URL de la API.

4. **Ejecutar en desarrollo y validar:**
   ```bash
   npm run dev
   npm run lint
   ```

---

## Próximas mejoras (Roadmap)

* **Gestión de salida de miembros con deuda:** Flujo guiado para resolver un error al añadir a alguien o sacarlo del grupo sin recalcular gastos antiguos (por ejemplo, creando una liquidación automática a nombre del organizador).
* **Vinculación exacta de liquidaciones:** Relacionar cada liquidación con los IDs de los gastos saldados para evitar saldos de ajuste al revocar pagos manuales o parciales.
* **Edición de liquidaciones:** Permitir ajustar el método de pago, la nota o el importe sin necesidad de revocar y volver a crear el registro.
* **Exportación de resúmenes:** Generación de un informe en PDF o CSV con el desglose de gastos, balances y liquidaciones del viaje.
* **Notificaciones y recordatorios:** Avisos para invitaciones pendientes y recordatorios amistosos de saldos por liquidar.
* **Soporte multidivisa:** Conversión automática de gastos realizados en otra moneda usando el tipo de cambio del día.

## Autor

Desarrollado por **Daniel Guillen Oliver**.